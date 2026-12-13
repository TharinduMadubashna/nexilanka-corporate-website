import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllServicesAdmin, createService } from '@/lib/cms/services';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const services = getAllServicesAdmin();
    return NextResponse.json({ success: true, services });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const body = await req.json();

    if (!body.serviceCode || !body.title || !body.shortTitle || !body.tagline || !body.description) {
      return NextResponse.json(
        { error: 'Missing required fields: serviceCode, title, shortTitle, tagline, description are mandatory.' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = createService(body, user.id, ipAddress);

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    if (err.message && err.message.includes('DUPLICATE_SERVICE_CODE')) {
      return NextResponse.json({ error: err.message, code: 'DUPLICATE_SERVICE_CODE' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
