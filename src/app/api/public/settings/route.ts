import { NextResponse } from 'next/server';
import { getPublishedSettings } from '@/lib/cms/settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = getPublishedSettings();
  return NextResponse.json(
    {
      success: true,
      settings,
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
