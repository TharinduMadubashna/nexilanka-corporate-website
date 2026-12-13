import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getSectionRevisions } from '@/lib/cms/sections';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const sectionId = parseInt(id, 10);

    const revisions = getSectionRevisions(sectionId);
    return NextResponse.json({ success: true, revisions });
  } catch (err) {
    return handleAuthError(err);
  }
}
