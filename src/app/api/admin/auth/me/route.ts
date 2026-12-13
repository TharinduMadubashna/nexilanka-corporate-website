import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { CSRF_COOKIE_NAME } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      csrfToken: user.csrfToken,
    });

    response.cookies.set(CSRF_COOKIE_NAME, user.csrfToken, {
      httpOnly: false, // Accessible by client-side JavaScript for CSRF header injection
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return response;
  } catch (err) {
    return handleAuthError(err);
  }
}
