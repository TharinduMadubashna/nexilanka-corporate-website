import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { listAdminUsers, createAdminUser } from '@/lib/cms/users';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // Only Super Admin can view the administrative user roster
    await requireAuth(req, ['super_admin']);
    const users = listAdminUsers();
    return NextResponse.json({ success: true, users });
  } catch (err: any) {
    return handleAuthError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    // Only Super Admin can create administrative accounts
    const user = await requireAuth(req, ['super_admin']);
    const body = await req.json();

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD: Expected valid JSON request body', code: 'INVALID_PAYLOAD' },
        { status: 400 }
      );
    }

    const ipAddress =
      req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    const result = await createAdminUser(body, user, ipAddress);
    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    if (err.message && err.message.startsWith('DUPLICATE_USER')) {
      return NextResponse.json({ error: err.message, code: 'DUPLICATE_USER' }, { status: 409 });
    }
    if (
      err.message &&
      (err.message.startsWith('WEAK_PASSWORD') ||
        err.message.startsWith('INVALID_USERNAME') ||
        err.message.startsWith('INVALID_EMAIL') ||
        err.message.startsWith('INVALID_FULL_NAME') ||
        err.message.startsWith('INVALID_ROLE'))
    ) {
      return NextResponse.json({ error: err.message, code: 'INVALID_INPUT' }, { status: 400 });
    }
    return handleAuthError(err);
  }
}
