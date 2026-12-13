import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { toggleAdminUserStatus, updateAdminUserRole } from '@/lib/cms/users';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const { id } = await params;
    const targetUserId = parseInt(id, 10);

    if (isNaN(targetUserId) || targetUserId <= 0) {
      return NextResponse.json(
        { error: 'INVALID_ID: Target user ID must be a positive integer', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await req.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD: Expected valid JSON request body', code: 'INVALID_PAYLOAD' },
        { status: 400 }
      );
    }

    const ipAddress =
      req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    // Handle Active/Inactive status toggle
    if (typeof body.isActive === 'boolean') {
      const toggleRes = toggleAdminUserStatus(targetUserId, body.isActive, user, ipAddress);
      return NextResponse.json(toggleRes);
    }

    // Handle Role update
    if (typeof body.role === 'string') {
      const roleRes = updateAdminUserRole(
        targetUserId,
        body.role as 'super_admin' | 'editor',
        user,
        ipAddress
      );
      return NextResponse.json(roleRes);
    }

    return NextResponse.json(
      { error: 'INVALID_ACTION: Body must include either "isActive" (boolean) or "role" (string)', code: 'INVALID_ACTION' },
      { status: 400 }
    );
  } catch (err: any) {
    if (
      err.message &&
      (err.message.startsWith('SELF_DEACTIVATION_PREVENTED') ||
        err.message.startsWith('LAST_SUPER_ADMIN_PROTECTED'))
    ) {
      return NextResponse.json({ error: err.message, code: 'PROTECTION_VIOLATION' }, { status: 403 });
    }
    if (err.message && err.message.startsWith('USER_NOT_FOUND')) {
      return NextResponse.json({ error: err.message, code: 'USER_NOT_FOUND' }, { status: 404 });
    }
    if (err.message && err.message.startsWith('INVALID_ROLE')) {
      return NextResponse.json({ error: err.message, code: 'INVALID_ROLE' }, { status: 400 });
    }
    return handleAuthError(err);
  }
}
