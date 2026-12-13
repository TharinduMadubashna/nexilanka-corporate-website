import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { discardDraftSettings } from '@/lib/cms/settings';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const ipAddress =
      req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    const result = discardDraftSettings(user.id, ipAddress);
    return NextResponse.json(result);
  } catch (err: any) {
    return handleAuthError(err);
  }
}
