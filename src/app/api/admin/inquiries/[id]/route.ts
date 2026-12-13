import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import {
  getInquiryByIdAdmin,
  updateInquiryStatus,
  deleteInquiry,
} from '@/lib/cms/inquiries';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const inquiryId = parseInt(id, 10);

    const inquiry = getInquiryByIdAdmin(inquiryId);
    if (!inquiry) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, inquiry });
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
    const inquiryId = parseInt(id, 10);

    const body = await req.json();
    const status = body?.status;
    const internalNotes = body?.internalNotes ?? body?.internal_notes;

    const validStatuses = ['new', 'in_review', 'responded', 'archived'];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `INVALID_STATUS: Status must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = updateInquiryStatus(inquiryId, status || 'new', internalNotes, user.id, ipAddress);

    return NextResponse.json({ success: true, inquiry: result, ...result });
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
    const inquiryId = parseInt(id, 10);

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = deleteInquiry(inquiryId, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('NOT_FOUND')) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleAuthError(err);
  }
}
