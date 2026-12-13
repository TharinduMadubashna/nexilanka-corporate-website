import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin', 'editor']);
    const { id } = await params;
    const pageId = parseInt(id, 10);

    const current = sqlite.prepare('SELECT * FROM pages WHERE id = ?').get(pageId) as any;
    if (!current) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    sqlite.prepare(`
      UPDATE pages
      SET draft_meta_title = published_meta_title,
          draft_meta_description = published_meta_description,
          has_unpublished_changes = 0,
          draft_updated_at = ?
      WHERE id = ?
    `).run(now, pageId);

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DISCARD_PAGE_DRAFT', 'page', ?, ?, ?)
    `).run(user.id, String(pageId), `Discarded draft metadata for page '${current.slug}'`, ipAddress);

    return NextResponse.json({ success: true, message: 'Draft changes discarded' });
  } catch (err) {
    return handleAuthError(err);
  }
}
