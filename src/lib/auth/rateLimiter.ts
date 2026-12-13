import { sqlite } from '../db/client';

export interface RateLimitStatus {
  isLocked: boolean;
  remainingAttempts: number;
  lockoutRemainingMinutes?: number;
  reason?: 'ACCOUNT_LOCKED' | 'IP_BLOCKED';
}

const MAX_ACCOUNT_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 10;
const LOCKOUT_MINUTES = 15;

// In-memory sliding window IP tracker (per process)
interface IpAttemptRecord {
  count: number;
  blockedUntil?: number;
}
const ipAttempts = new Map<string, IpAttemptRecord>();

/**
 * Checks both IP-based and Account-based lockout state.
 */
export function checkRateLimits(username: string, ipAddress: string): RateLimitStatus {
  const now = Date.now();

  // 1. IP-level denial-of-service / credential stuffing protection
  const ipRec = ipAttempts.get(ipAddress);
  if (ipRec?.blockedUntil && ipRec.blockedUntil > now) {
    const remainingMinutes = Math.ceil((ipRec.blockedUntil - now) / (60 * 1000));
    return {
      isLocked: true,
      remainingAttempts: 0,
      lockoutRemainingMinutes: remainingMinutes,
      reason: 'IP_BLOCKED',
    };
  }

  // 2. Account-level lockout
  const user = sqlite.prepare(
    'SELECT failed_login_attempts, lockout_until FROM admin_users WHERE username = ?'
  ).get(username) as { failed_login_attempts: number; lockout_until: string | null } | undefined;

  if (user?.lockout_until) {
    const lockTime = new Date(user.lockout_until).getTime();
    if (lockTime > now) {
      const remainingMinutes = Math.ceil((lockTime - now) / (60 * 1000));
      return {
        isLocked: true,
        remainingAttempts: 0,
        lockoutRemainingMinutes: remainingMinutes,
        reason: 'ACCOUNT_LOCKED',
      };
    } else {
      // Auto-reset expired lockout
      sqlite.prepare('UPDATE admin_users SET lockout_until = NULL, failed_login_attempts = 0 WHERE username = ?').run(username);
    }
  }

  const remaining = Math.max(0, MAX_ACCOUNT_ATTEMPTS - (user?.failed_login_attempts || 0));
  return { isLocked: false, remainingAttempts: remaining };
}

/**
 * Records failed login attempt for both IP and Account.
 */
export function recordFailedLogin(username: string, ipAddress: string): RateLimitStatus {
  const now = Date.now();

  // 1. Update IP tracking
  const ipRec = ipAttempts.get(ipAddress) || { count: 0 };
  ipRec.count += 1;
  if (ipRec.count >= MAX_IP_ATTEMPTS) {
    ipRec.blockedUntil = now + LOCKOUT_MINUTES * 60 * 1000;
    ipAttempts.set(ipAddress, ipRec);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (action_type, entity_type, entity_id, details, ip_address)
      VALUES ('IP_RATE_LIMITED', 'network_ip', ?, ?, ?)
    `).run(ipAddress, `IP blocked for ${LOCKOUT_MINUTES} min after ${ipRec.count} cumulative failed attempts`, ipAddress);

    return {
      isLocked: true,
      remainingAttempts: 0,
      lockoutRemainingMinutes: LOCKOUT_MINUTES,
      reason: 'IP_BLOCKED',
    };
  }
  ipAttempts.set(ipAddress, ipRec);

  // 2. Update Account tracking in database
  const user = sqlite.prepare('SELECT id, failed_login_attempts FROM admin_users WHERE username = ?').get(username) as { id: number; failed_login_attempts: number } | undefined;

  if (!user) {
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (action_type, entity_type, entity_id, details, ip_address)
      VALUES ('LOGIN_FAILED', 'admin_user', ?, 'Failed login attempt with non-existent username', ?)
    `).run(username, ipAddress);
    return { isLocked: false, remainingAttempts: MAX_ACCOUNT_ATTEMPTS - 1 };
  }

  const newAttempts = (user.failed_login_attempts || 0) + 1;

  if (newAttempts >= MAX_ACCOUNT_ATTEMPTS) {
    const lockoutUntil = new Date(now + LOCKOUT_MINUTES * 60 * 1000).toISOString();
    sqlite.prepare(`
      UPDATE admin_users 
      SET failed_login_attempts = ?, lockout_until = ?
      WHERE id = ?
    `).run(newAttempts, lockoutUntil, user.id);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'ACCOUNT_LOCKOUT', 'admin_user', ?, ?, ?)
    `).run(user.id, String(user.id), `Account locked for ${LOCKOUT_MINUTES} min after ${newAttempts} failures`, ipAddress);

    return {
      isLocked: true,
      remainingAttempts: 0,
      lockoutRemainingMinutes: LOCKOUT_MINUTES,
      reason: 'ACCOUNT_LOCKED',
    };
  } else {
    sqlite.prepare(`
      UPDATE admin_users 
      SET failed_login_attempts = ?
      WHERE id = ?
    `).run(newAttempts, user.id);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'LOGIN_FAILED', 'admin_user', ?, ?, ?)
    `).run(user.id, String(user.id), `Invalid password. Attempt ${newAttempts}/${MAX_ACCOUNT_ATTEMPTS}`, ipAddress);

    return { isLocked: false, remainingAttempts: MAX_ACCOUNT_ATTEMPTS - newAttempts };
  }
}

/**
 * Records successful login: clears counters and updates last_login.
 */
export function recordSuccessfulLogin(userId: number, ipAddress: string): void {
  const now = new Date().toISOString();
  sqlite.prepare(`
    UPDATE admin_users 
    SET failed_login_attempts = 0, lockout_until = NULL, last_login = ?
    WHERE id = ?
  `).run(now, userId);

  // Clear IP attempt count for this client on success
  ipAttempts.delete(ipAddress);

  sqlite.prepare(`
    INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
    VALUES (?, 'LOGIN_SUCCESS', 'admin_user', ?, 'Authenticated successfully into Admin Dashboard', ?)
  `).run(userId, String(userId), ipAddress);
}

/**
 * Records an explicit logout event and increments token_version to immediately revoke all active JWT tokens!
 */
export function recordLogout(userId: number, ipAddress: string): void {
  sqlite.prepare(`
    UPDATE admin_users 
    SET token_version = token_version + 1
    WHERE id = ?
  `).run(userId);

  sqlite.prepare(`
    INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
    VALUES (?, 'LOGOUT', 'admin_user', ?, 'Admin session terminated gracefully and server-side token version incremented (revoked)', ?)
  `).run(userId, String(userId), ipAddress);
}
