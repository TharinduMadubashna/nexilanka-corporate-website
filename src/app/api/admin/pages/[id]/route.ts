import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const pageId = parseInt(id, 10);

    const page = sqlite.prepare('SELECT * FROM pages WHERE id = ?').get(pageId);
    if (!page) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    const sections = sqlite.prepare('SELECT * FROM page_sections WHERE page_id = ? ORDER BY published_display_order ASC').all(pageId);

    return NextResponse.json({ success: true, page, sections });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin', 'editor']);
    const { id } = await params;
    const pageId = parseInt(id, 10);

    const body = await req.json();
    const { title, draftMetaTitle, draftMetaDescription } = body;

    const current = sqlite.prepare('SELECT * FROM pages WHERE id = ?').get(pageId) as any;
    if (!current) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    sqlite.prepare(`
      UPDATE pages
      SET title = COALESCE(?, title),
          draft_meta_title = COALESCE(?, draft_meta_title),
          draft_meta_description = COALESCE(?, draft_meta_description),
          has_unpublished_changes = 1,
          draft_updated_at = ?
      WHERE id = ?
    `).run(title, draftMetaTitle, draftMetaDescription, now, pageId);

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'UPDATE_PAGE_DRAFT', 'page', ?, ?, ?)
    `).run(user.id, String(pageId), `Updated draft metadata for page '${current.slug}'`, ipAddress);

    return NextResponse.json({ success: true, message: 'Page draft updated' });
  } catch (err) {
    return handleAuthError(err);
  }
}

export const PATCH = PUT;

