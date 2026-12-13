import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { getAllInquiriesAdmin, getInquiryMetrics } from '@/lib/cms/inquiries';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;
    const service = searchParams.get('service') || undefined;
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 20;

    const result = getAllInquiriesAdmin({ search, status, service, page, limit });
    const metrics = getInquiryMetrics();

    return NextResponse.json({
      success: true,
      items: result.items,
      inquiries: result.items,
      total: result.pagination.total,
      page: result.pagination.page,
      limit: result.pagination.limit,
      totalPages: result.pagination.totalPages,
      pagination: result.pagination,
      metrics,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}
