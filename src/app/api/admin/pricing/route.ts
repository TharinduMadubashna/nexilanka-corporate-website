import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllPricingPackagesAdmin, createPricingPackage } from '@/lib/cms/pricing';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const serviceIdParam = searchParams.get('serviceId');
    const serviceId = serviceIdParam ? parseInt(serviceIdParam, 10) : undefined;

    const packages = getAllPricingPackagesAdmin(serviceId);
    return NextResponse.json({ success: true, packages });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const body = await req.json();

    if (!body.serviceId || !body.packageName || !body.priceDisplay || !body.description) {
      return NextResponse.json(
        { error: 'Missing required fields: serviceId, packageName, priceDisplay, and description are mandatory.' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = createPricingPackage(body, user.id, ipAddress);

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    if (err.message && err.message.includes('INVALID_SERVICE_ID')) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return handleAuthError(err);
  }
}
