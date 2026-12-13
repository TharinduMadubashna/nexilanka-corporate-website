import { NextRequest, NextResponse } from 'next/server';
import { sqlite } from '@/lib/db/client';
import { verifyPassword } from '@/lib/auth/password';
import { createSessionToken, SESSION_COOKIE_NAME, CSRF_COOKIE_NAME } from '@/lib/auth/session';
import { checkRateLimits, recordFailedLogin, recordSuccessfulLogin } from '@/lib/auth/rateLimiter';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    // 1. Dual-layer rate limiting: check IP block & Account lockout
    const rateLimit = checkRateLimits(username.trim(), ipAddress);
    if (rateLimit.isLocked) {
      const isIp = rateLimit.reason === 'IP_BLOCKED';
      return NextResponse.json(
        {
          error: isIp
            ? `Too many failed attempts from your IP address. Please retry in ${rateLimit.lockoutRemainingMinutes} minutes.`
            : `Account is temporarily locked due to excessive failed attempts. Please retry in ${rateLimit.lockoutRemainingMinutes} minutes.`,
          code: rateLimit.reason,
          lockoutRemainingMinutes: rateLimit.lockoutRemainingMinutes,
        },
        { status: 429 }
      );
    }

    // 2. Query user from database
    const user = sqlite.prepare(`
      SELECT id, username, email, password_hash, full_name, role, is_active, token_version, must_change_password
      FROM admin_users
      WHERE username = ?
    `).get(username.trim()) as any;

    if (!user || user.is_active !== 1) {
      const status = recordFailedLogin(username.trim(), ipAddress);
      if (status.isLocked) {
        return NextResponse.json(
          {
            error: `Maximum failed attempts reached. System locked for ${status.lockoutRemainingMinutes} minutes.`,
            code: status.reason || 'IP_BLOCKED',
            lockoutRemainingMinutes: status.lockoutRemainingMinutes,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: 'Invalid username or password',
          code: 'INVALID_CREDENTIALS',
          remainingAttempts: status.remainingAttempts,
        },
        { status: 401 }
      );
    }

    // 3. Verify password hash using scrypt
    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      const status = recordFailedLogin(user.username, ipAddress);
      if (status.isLocked) {
        return NextResponse.json(
          {
            error: `Maximum failed attempts reached. System locked for ${status.lockoutRemainingMinutes} minutes.`,
            code: status.reason || 'ACCOUNT_LOCKED',
            lockoutRemainingMinutes: status.lockoutRemainingMinutes,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: 'Invalid username or password',
          code: 'INVALID_CREDENTIALS',
          remainingAttempts: status.remainingAttempts,
        },
        { status: 401 }
      );
    }

    // 4. Successful login
    recordSuccessfulLogin(user.id, ipAddress);

    // 5. Generate session token with current token_version
    const { token, csrfToken, expiresAt } = await createSessionToken({
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      tokenVersion: user.token_version,
      mustChangePassword: user.must_change_password,
    });

    // 6. Set HTTP-only secure cookie
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        mustChangePassword: user.must_change_password === 1,
      },
      csrfToken,
      expiresAt: expiresAt.toISOString(),
      requiresPasswordChange: user.must_change_password === 1,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });

    response.cookies.set(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false, // Accessible by client-side JavaScript for CSRF header injection
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
