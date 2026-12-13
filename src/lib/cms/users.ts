import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import { hashPassword } from '../auth/password';
import { AuthenticatedUser } from '../auth/guard';

export interface AdminUserRecord {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'editor';
  isActive: number;
  lastLogin: string | null;
  createdAt: string;
  failedLoginAttempts: number;
}

export interface CreateAdminUserInput {
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'editor';
  password: string;
}

/**
 * Validates password strength:
 * - At least 10 characters
 * - Contains at least one uppercase letter
 * - Contains at least one lowercase letter
 * - Contains at least one digit
 * - Contains at least one special character
 */
export function validatePasswordStrength(password: string): { isValid: boolean; message?: string } {
  if (!password || password.length < 10) {
    return { isValid: false, message: 'Password must be at least 10 characters in length.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter (A-Z).' };
  }
  if (!/[a-z]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one lowercase letter (a-z).' };
  }
  if (!/[0-9]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one number (0-9).' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one special character (!@#$%^&*).' };
  }
  return { isValid: true };
}

/**
 * Lists all administrative accounts.
 * Sensitive fields (password_hash) are strictly omitted.
 */
export function listAdminUsers(): AdminUserRecord[] {
  const rows = sqlite.prepare(`
    SELECT id, username, email, full_name as fullName, role, is_active as isActive, 
           last_login as lastLogin, created_at as createdAt, failed_login_attempts as failedLoginAttempts
    FROM admin_users
    ORDER BY id ASC
  `).all() as AdminUserRecord[];

  return rows;
}

/**
 * Creates a new administrator account (Super Admin only).
 */
export async function createAdminUser(
  input: CreateAdminUserInput,
  actor: AuthenticatedUser,
  ipAddress: string
): Promise<{ success: boolean; user: AdminUserRecord }> {
  if (actor.role !== 'super_admin') {
    throw new Error('FORBIDDEN: Only a Super Admin can create new administrative accounts.');
  }

  const username = input.username?.trim().toLowerCase();
  if (!username || !/^[a-z0-9_]{3,30}$/.test(username)) {
    throw new Error('INVALID_USERNAME: Username must be 3-30 characters long and contain only alphanumeric characters and underscores.');
  }

  const email = input.email?.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email) || email.length > 254) {
    throw new Error('INVALID_EMAIL: Please provide a valid, RFC-compliant email address.');
  }

  const fullName = input.fullName?.trim();
  if (!fullName || fullName.length < 2 || fullName.length > 100) {
    throw new Error('INVALID_FULL_NAME: Full name is required and must be between 2 and 100 characters.');
  }

  const role = input.role;
  if (role !== 'super_admin' && role !== 'editor') {
    throw new Error('INVALID_ROLE: Role must be either "editor" or "super_admin".');
  }

  const pwdValidation = validatePasswordStrength(input.password);
  if (!pwdValidation.isValid) {
    throw new Error(`WEAK_PASSWORD: ${pwdValidation.message}`);
  }

  // Check unique constraints
  const existingUser = sqlite.prepare('SELECT id FROM admin_users WHERE username = ? OR email = ?').get(username, email);
  if (existingUser) {
    throw new Error('DUPLICATE_USER: An administrative user with this username or email address already exists.');
  }

  const hashedPassword = await hashPassword(input.password);

  return runImmediateTransaction(() => {
    const insertRes = sqlite.prepare(`
      INSERT INTO admin_users (
        username, email, password_hash, full_name, role, is_active, 
        failed_login_attempts, token_version, must_change_password, created_at
      ) VALUES (?, ?, ?, ?, ?, 1, 0, 1, 0, datetime('now'))
    `).run(username, email, hashedPassword, fullName, role);

    const newUserId = Number(insertRes.lastInsertRowid);

    // Audit log entry
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'USER_CREATED', 'admin_users', ?, ?, ?, datetime('now'))
    `).run(
      actor.id,
      newUserId,
      JSON.stringify({ created_username: username, created_email: email, assigned_role: role }),
      ipAddress
    );

    const createdRecord: AdminUserRecord = {
      id: newUserId,
      username,
      email,
      fullName,
      role,
      isActive: 1,
      lastLogin: null,
      createdAt: new Date().toISOString(),
      failedLoginAttempts: 0,
    };

    return { success: true, user: createdRecord };
  });
}

/**
 * Toggles an administrator account between Active (1) and Inactive (0).
 */
export function toggleAdminUserStatus(
  targetUserId: number,
  isActive: boolean,
  actor: AuthenticatedUser,
  ipAddress: string
): { success: boolean; targetUserId: number; isActive: number } {
  if (actor.role !== 'super_admin') {
    throw new Error('FORBIDDEN: Only a Super Admin can modify account activation status.');
  }

  if (actor.id === targetUserId && !isActive) {
    throw new Error('SELF_DEACTIVATION_PREVENTED: You cannot deactivate your own active Super Admin session.');
  }

  const target = sqlite.prepare('SELECT id, username, role, is_active, token_version FROM admin_users WHERE id = ?').get(targetUserId) as any;
  if (!target) {
    throw new Error('USER_NOT_FOUND: The requested administrative user does not exist.');
  }

  // Prevent deactivating the last active super_admin
  if (!isActive && target.role === 'super_admin') {
    const activeSuperAdmins = sqlite.prepare('SELECT COUNT(*) as cnt FROM admin_users WHERE role = "super_admin" AND is_active = 1').get() as any;
    if (activeSuperAdmins.cnt <= 1) {
      throw new Error('LAST_SUPER_ADMIN_PROTECTED: Cannot deactivate the platform\'s sole active Super Admin account.');
    }
  }

  const newStatus = isActive ? 1 : 0;

  return runImmediateTransaction(() => {
    // Increment token_version so active sessions are immediately invalidated upon deactivation
    sqlite.prepare(`
      UPDATE admin_users 
      SET is_active = ?, token_version = token_version + 1, failed_login_attempts = 0
      WHERE id = ?
    `).run(newStatus, targetUserId);

    const action = newStatus === 1 ? 'USER_ACTIVATED' : 'USER_DEACTIVATED';
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, ?, 'admin_users', ?, ?, ?, datetime('now'))
    `).run(
      actor.id,
      action,
      targetUserId,
      JSON.stringify({ target_username: target.username, new_status: newStatus }),
      ipAddress
    );

    return { success: true, targetUserId, isActive: newStatus };
  });
}

/**
 * Updates an administrator's assigned role ('editor' or 'super_admin').
 */
export function updateAdminUserRole(
  targetUserId: number,
  newRole: 'super_admin' | 'editor',
  actor: AuthenticatedUser,
  ipAddress: string
): { success: boolean; targetUserId: number; newRole: string } {
  if (actor.role !== 'super_admin') {
    throw new Error('FORBIDDEN: Only a Super Admin can modify user authorization roles.');
  }

  if (newRole !== 'super_admin' && newRole !== 'editor') {
    throw new Error('INVALID_ROLE: Role must be either "editor" or "super_admin".');
  }

  const target = sqlite.prepare('SELECT id, username, role FROM admin_users WHERE id = ?').get(targetUserId) as any;
  if (!target) {
    throw new Error('USER_NOT_FOUND: The requested administrative user does not exist.');
  }

  if (target.role === 'super_admin' && newRole === 'editor') {
    const activeSuperAdmins = sqlite.prepare('SELECT COUNT(*) as cnt FROM admin_users WHERE role = "super_admin" AND is_active = 1').get() as any;
    if (activeSuperAdmins.cnt <= 1) {
      throw new Error('LAST_SUPER_ADMIN_PROTECTED: Cannot demote the platform\'s sole active Super Admin account.');
    }
  }

  return runImmediateTransaction(() => {
    sqlite.prepare(`
      UPDATE admin_users 
      SET role = ?, token_version = token_version + 1 
      WHERE id = ?
    `).run(newRole, targetUserId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'USER_ROLE_UPDATED', 'admin_users', ?, ?, ?, datetime('now'))
    `).run(
      actor.id,
      targetUserId,
      JSON.stringify({ target_username: target.username, previous_role: target.role, updated_role: newRole }),
      ipAddress
    );

    return { success: true, targetUserId, newRole };
  });
}
