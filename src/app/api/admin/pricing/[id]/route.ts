import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getPricingPackageByIdAdmin, updatePricingPackageDraft, deletePricingPackage } from '@/lib/cms/pricing';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req);
    const { id } = await params;
    const packageId = parseInt(id, 10);

    const pkg = getPricingPackageByIdAdmin(packageId);
    if (!pkg) {
      return NextResponse.json({ error: 'Pricing package not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, package: pkg });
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
    const packageId = parseInt(id, 10);

    const body = await req.json();
    const { concurrencyToken, ...payload } = body;

    if (!concurrencyToken) {
      return NextResponse.json(
        { error: 'A concurrencyToken is required for optimistic concurrency control' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = updatePricingPackageDraft(packageId, payload, concurrencyToken, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('CONCURRENCY_CONFLICT')) {
      return NextResponse.json({ error: err.message, code: 'CONCURRENCY_CONFLICT' }, { status: 409 });
    }
    if (err.message && err.message.includes('INVALID_SERVICE_ID')) {
      return NextResponse.json({ error: err.message }, { status: 400 });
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
    const packageId = parseInt(id, 10);

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = deletePricingPackage(packageId, user.id, ipAddress);

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('ENTITY_NOT_FOUND')) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleAuthError(err);
  }
}
