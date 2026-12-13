import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllArticlesAdmin, createArticle } from '@/lib/cms/articles';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const articles = getAllArticlesAdmin();
    return NextResponse.json({ success: true, articles });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req, ['super_admin', 'editor']);
    const body = await req.json();

    if (!body.slug || !body.title || !body.excerpt) {
      return NextResponse.json(
        { error: 'Missing required fields: slug, title, and excerpt are mandatory.' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = createArticle(body, user.id, ipAddress);

    return NextResponse.json({ success: true, article: result, ...result }, { status: 201 });
  } catch (err: any) {
    if (err.message && err.message.includes('DUPLICATE_SLUG')) {
      return NextResponse.json({ error: err.message, code: 'DUPLICATE_SLUG' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
