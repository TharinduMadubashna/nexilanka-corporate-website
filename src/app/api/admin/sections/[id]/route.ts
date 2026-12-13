import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';
import { updateSectionDraft } from '@/lib/cms/sections';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const sectionId = parseInt(id, 10);

    const section = sqlite.prepare(`
      SELECT s.*, p.slug as page_slug, p.title as page_title
      FROM page_sections s
      JOIN pages p ON s.page_id = p.id
      WHERE s.id = ?
    `).get(sectionId);

    if (!section) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, section });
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
    const sectionId = parseInt(id, 10);

    const body = await req.json();
    const { concurrencyToken, ...payload } = body;

    if (!concurrencyToken) {
      return NextResponse.json(
        { error: 'A concurrencyToken is required for optimistic concurrency control' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = updateSectionDraft(sectionId, payload, concurrencyToken, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('CONCURRENCY_CONFLICT')) {
      return NextResponse.json({ error: err.message, code: 'CONCURRENCY_CONFLICT' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}

export const PATCH = PUT;

