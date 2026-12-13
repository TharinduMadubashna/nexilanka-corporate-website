import { NextRequest, NextResponse } from 'next/server';
import { PREVIEW_COOKIE_NAME } from '@/lib/cms/preview';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const redirectPath = searchParams.get('redirect') || '/';
  const targetUrl = redirectPath.startsWith('/') ? redirectPath : `/${redirectPath}`;

  const response = NextResponse.redirect(new URL(targetUrl, req.url));

  // Clear preview cookie
  response.cookies.set({
    name: PREVIEW_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
