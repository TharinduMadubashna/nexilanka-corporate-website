import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { publishSection } from '@/lib/cms/sections';
import { revalidatePath } from 'next/cache';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin']); // Super-Admin publishing authority
    const { id } = await params;
    const sectionId = parseInt(id, 10);

    const body = await req.json();
    const { concurrencyToken } = body;

    if (!concurrencyToken) {
      return NextResponse.json(
        { error: 'A concurrencyToken is required for publishing' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = publishSection(sectionId, concurrencyToken, user.id, ipAddress);

    // Revalidate public path on publish
    revalidatePath('/', 'layout');

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('CONCURRENCY_CONFLICT')) {
      return NextResponse.json({ error: err.message, code: 'CONCURRENCY_CONFLICT' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
