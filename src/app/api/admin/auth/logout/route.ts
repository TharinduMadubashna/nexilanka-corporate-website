import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken, SESSION_COOKIE_NAME, CSRF_COOKIE_NAME } from '@/lib/auth/session';
import { recordLogout } from '@/lib/auth/rateLimiter';

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    if (sessionCookie) {
      const payload = await verifySessionToken(sessionCookie);
      if (payload) {
        recordLogout(parseInt(payload.sub, 10), ipAddress);
      }
    }

    const response = NextResponse.json({ success: true, message: 'Logged out successfully' });

    // Clear session and CSRF cookies
    response.cookies.set(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(0),
    });

    response.cookies.set(CSRF_COOKIE_NAME, '', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(0),
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Logout failed' }, { status: 500 });
  }
}
