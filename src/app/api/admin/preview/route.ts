import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/guard';
import { generatePreviewToken, verifyPreviewToken, PREVIEW_COOKIE_NAME } from '@/lib/cms/preview';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug') || '/';
  const token = searchParams.get('token');

  let authorized = false;
  let signedToken = token;

  if (token) {
    const verified = verifyPreviewToken(token);
    if (verified.valid) {
      authorized = true;
    }
  }

  // If no token or token invalid, check if active admin session exists
  if (!authorized) {
    try {
      const user = await requireAuth(req);
      if (user) {
        authorized = true;
        signedToken = generatePreviewToken(slug, user.id);
      }
    } catch {
      authorized = false;
    }
  }

  if (!authorized || !signedToken) {
    return NextResponse.json(
      { error: 'Unauthorized: Valid admin session or signed preview token required' },
      { status: 401 }
    );
  }

  // Safe relative redirect target
  const targetUrl = slug.startsWith('/') ? slug : `/${slug}`;
  const response = NextResponse.redirect(new URL(targetUrl, req.url));

  // Set secure preview cookie (1 hour expiry)
  response.cookies.set({
    name: PREVIEW_COOKIE_NAME,
    value: signedToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 3600, // 1 hour
  });

  return response;
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    let slug = '/';
    try {
      const body = await req.json();
      if (body && body.slug) slug = body.slug;
    } catch {}

    const signedToken = generatePreviewToken(slug, user.id);
    const targetUrl = slug.startsWith('/') ? slug : `/${slug}`;
    const response = NextResponse.json({
      success: true,
      previewUrl: targetUrl,
      token: signedToken,
    });

    response.cookies.set({
      name: PREVIEW_COOKIE_NAME,
      value: signedToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 3600,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: 'Unauthorized: Valid admin session required' },
      { status: 401 }
    );
  }
}

