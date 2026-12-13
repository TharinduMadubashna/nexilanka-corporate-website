import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);

    const { searchParams } = new URL(req.url);
    const pageId = searchParams.get('pageId');
    const pageSlug = searchParams.get('pageSlug');

    let query = `
      SELECT s.*, p.slug as page_slug, p.title as page_title
      FROM page_sections s
      JOIN pages p ON s.page_id = p.id
    `;
    const params: any[] = [];

    if (pageId) {
      query += ' WHERE s.page_id = ?';
      params.push(parseInt(pageId, 10));
    } else if (pageSlug) {
      query += ' WHERE p.slug = ?';
      params.push(pageSlug);
    }

    query += ' ORDER BY s.page_id ASC, s.published_display_order ASC';

    const sections = sqlite.prepare(query).all(...params);
    return NextResponse.json({ success: true, sections });
  } catch (err) {
    return handleAuthError(err);
  }
}
