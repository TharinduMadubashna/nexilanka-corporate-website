import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllMediaAdmin } from '@/lib/cms/media';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const mimeType = searchParams.get('mimeType') || searchParams.get('mime') || undefined;
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 24;

    const result = getAllMediaAdmin({ search, mimeType, page, limit });
    return NextResponse.json({
      success: true,
      items: result.items,
      media: result.items,
      total: result.pagination.total,
      page: result.pagination.page,
      limit: result.pagination.limit,
      totalPages: result.pagination.totalPages,
      pagination: result.pagination,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}
