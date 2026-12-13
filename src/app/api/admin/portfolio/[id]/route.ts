import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import {
  getPortfolioProjectByIdAdmin,
  updatePortfolioProjectDraft,
  deletePortfolioProject,
} from '@/lib/cms/portfolio';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const projectId = parseInt(id, 10);

    const project = getPortfolioProjectByIdAdmin(projectId);
    if (!project) {
      return NextResponse.json({ error: 'Portfolio project not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, project });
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
    const projectId = parseInt(id, 10);

    const body = await req.json();
    const { concurrencyToken, ...payload } = body;

    if (!concurrencyToken) {
      return NextResponse.json(
        { error: 'A concurrencyToken is required for optimistic concurrency control' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = updatePortfolioProjectDraft(projectId, payload, concurrencyToken, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('CONCURRENCY_CONFLICT')) {
      return NextResponse.json({ error: err.message, code: 'CONCURRENCY_CONFLICT' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}

export const PUT = PATCH;

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const { id } = await params;
    const projectId = parseInt(id, 10);

    const body = await req.json().catch(() => ({}));
    const concurrencyToken = body?.concurrencyToken || '';

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = deletePortfolioProject(projectId, concurrencyToken, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('NOT_FOUND')) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err.message && err.message.includes('CONCURRENCY_CONFLICT')) {
      return NextResponse.json({ error: err.message, code: 'CONCURRENCY_CONFLICT' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
