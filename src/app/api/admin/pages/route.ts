import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);

    const pages = sqlite.prepare(`
      SELECT p.*, COUNT(s.id) as section_count
      FROM pages p
      LEFT JOIN page_sections s ON p.id = s.page_id
      GROUP BY p.id
      ORDER BY p.id ASC
    `).all();

    return NextResponse.json({ success: true, pages });
  } catch (err) {
    return handleAuthError(err);
  }
}
