import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    // Authenticate user (permits users with mustChangePassword flag)
    const user = await requireAuth(req, undefined, true);
    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'New password and confirmation do not match' }, { status: 400 });
    }

    // Password complexity check
    const isStrong =
      newPassword.length >= 10 &&
      /[A-Z]/.test(newPassword) &&
      /[a-z]/.test(newPassword) &&
      /[0-9]/.test(newPassword) &&
      /[^A-Za-z0-9]/.test(newPassword);

    if (!isStrong) {
      return NextResponse.json(
        {
          error:
            'Password must be at least 10 characters and contain uppercase, lowercase, numbers, and symbols.',
        },
        { status: 400 }
      );
    }

    // Query user record to verify current password
    const dbUser = sqlite.prepare('SELECT password_hash, token_version FROM admin_users WHERE id = ?').get(user.id) as any;
    const currentValid = await verifyPassword(currentPassword, dbUser.password_hash);
    if (!currentValid) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 });
    }

    // Hash new password using scrypt
    const newHash = await hashPassword(newPassword);
    const newTokenVersion = (dbUser.token_version || 1) + 1;

    // Update database
    sqlite.prepare(`
      UPDATE admin_users 
      SET password_hash = ?, must_change_password = 0, token_version = ?
      WHERE id = ?
    `).run(newHash, newTokenVersion, user.id);

    // Audit log
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'PASSWORD_CHANGE', 'admin_user', ?, 'Administrative password updated successfully; old sessions revoked', ?)
    `).run(user.id, String(user.id), ipAddress);

    // Issue refreshed session token
    const { token, csrfToken, expiresAt } = await createSessionToken({
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      tokenVersion: newTokenVersion,
      mustChangePassword: 0,
    });

    const response = NextResponse.json({
      success: true,
      message: 'Password changed successfully. Active sessions refreshed.',
      csrfToken,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });

    return response;
  } catch (err) {
    return handleAuthError(err);
  }
}
