import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import {
  getMediaByIdAdmin,
  updateMediaMetadata,
  deleteMediaFile,
} from '@/lib/cms/media';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const mediaId = parseInt(id, 10);

    const media = getMediaByIdAdmin(mediaId);
    if (!media) {
      return NextResponse.json({ error: 'Media file not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, media });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin', 'editor']);
    const { id } = await params;
    const mediaId = parseInt(id, 10);

    const body = await req.json();
    const altText = body?.altText ?? body?.alt_text ?? '';

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = updateMediaMetadata(mediaId, altText, user.id, ipAddress);

    return NextResponse.json({ success: true, media: result, ...result });
  } catch (err: any) {
    if (err.message && err.message.includes('NOT_FOUND')) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleAuthError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const { id } = await params;
    const mediaId = parseInt(id, 10);

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = deleteMediaFile(mediaId, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('NOT_FOUND')) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err.message && err.message.includes('MEDIA_IN_USE')) {
      return NextResponse.json({ error: err.message, code: 'MEDIA_IN_USE' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
