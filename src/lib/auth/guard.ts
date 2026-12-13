import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken, SESSION_COOKIE_NAME, AdminSessionPayload } from './session';
import { sqlite } from '../db/client';

export class AuthError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number = 401) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
  }
}

export interface AuthenticatedUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'editor';
  tokenVersion: number;
  mustChangePassword: boolean;
  csrfToken: string;
}

/**
 * Server-Side Authentication & Authorization Guard.
 * Must be called on all protected /api/admin/* endpoints.
 */
export async function requireAuth(
  req: NextRequest,
  allowedRoles?: ('super_admin' | 'editor')[],
  allowPasswordChangeOnly: boolean = false
): Promise<AuthenticatedUser> {
  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    throw new AuthError('AUTHENTICATION_REQUIRED: No active admin session found', 401);
  }

  const payload = await verifySessionToken(sessionCookie);
  if (!payload) {
    throw new AuthError('INVALID_SESSION: Session token is expired or malformed', 401);
  }

  // Live database user check
  const userId = parseInt(payload.sub, 10);
  const user = sqlite.prepare(`
    SELECT id, username, email, full_name, role, is_active, lockout_until, token_version, must_change_password 
    FROM admin_users 
    WHERE id = ?
  `).get(userId) as any;

  if (!user || user.is_active !== 1) {
    throw new AuthError('ACCOUNT_DISABLED: This administrative account is inactive or revoked', 403);
  }

  // Server-side JWT revocation verification:
  // If the user logged out or changed passwords, token_version was incremented in the database.
  // Any previously copied JWT carries an older tokenVersion and is rejected immediately.
  if (payload.tokenVersion < user.token_version) {
    throw new AuthError('SESSION_REVOKED: This session token has been revoked upon logout or security reset', 401);
  }

  // Forced first-login password change check
  if (user.must_change_password === 1 && !allowPasswordChangeOnly) {
    throw new AuthError('PASSWORD_CHANGE_REQUIRED: You must change your temporary password before accessing administrative features', 403);
  }

  // Role validation
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    throw new AuthError(`FORBIDDEN: Requires one of [${allowedRoles.join(', ')}], user has '${user.role}'`, 403);
  }

  // CSRF validation on mutating operations (POST, PUT, DELETE, PATCH)
  const method = req.method.toUpperCase();
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    const clientCsrfToken = req.headers.get('x-csrf-token') || req.headers.get('X-CSRF-Token');
    if (!clientCsrfToken || clientCsrfToken !== payload.csrfToken) {
      throw new AuthError('CSRF_VALIDATION_FAILED: Invalid or missing CSRF token', 403);
    }
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    tokenVersion: user.token_version,
    mustChangePassword: user.must_change_password === 1,
    csrfToken: payload.csrfToken,
  };
}

/**
 * Standard error response helper for API routes.
 */
export function handleAuthError(err: any): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json(
      { error: err.message, code: err.message.split(':')[0] },
      { status: err.statusCode }
    );
  }
  return NextResponse.json(
    { error: err?.message || 'Internal Server Error' },
    { status: 500 }
  );
}
