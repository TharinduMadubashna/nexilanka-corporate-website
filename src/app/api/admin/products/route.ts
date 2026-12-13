import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllProductsAdmin, createProduct } from '@/lib/cms/products';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const products = getAllProductsAdmin();
    return NextResponse.json({ success: true, products });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const body = await req.json();

    if (!body.productCode || !body.title || !body.tagline || !body.description) {
      return NextResponse.json(
        { error: 'Missing required fields: productCode, title, tagline, description are mandatory.' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = createProduct(body, user.id, ipAddress);

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    if (err.message && err.message.includes('DUPLICATE_PRODUCT_CODE')) {
      return NextResponse.json({ error: err.message, code: 'DUPLICATE_PRODUCT_CODE' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
