import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllSettings, updateDraftSettings } from '@/lib/cms/settings';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const settings = getAllSettings();
    return NextResponse.json({ success: true, settings });
  } catch (err: any) {
    return handleAuthError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();

    if (!body || !body.settings || typeof body.settings !== 'object') {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD: Expected JSON object with "settings" property' },
        { status: 400 }
      );
    }

    const ipAddress =
      req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    const result = updateDraftSettings(body.settings, user.id, ipAddress);
    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.startsWith('WHATSAPP_ACTIVATION_REJECTED')) {
      return NextResponse.json({ error: err.message, code: 'WHATSAPP_ACTIVATION_REJECTED' }, { status: 400 });
    }
    if (err.message && err.message.startsWith('UNKNOWN_SETTING_KEY')) {
      return NextResponse.json({ error: err.message, code: 'UNKNOWN_SETTING_KEY' }, { status: 400 });
    }
    return handleAuthError(err);
  }
}
