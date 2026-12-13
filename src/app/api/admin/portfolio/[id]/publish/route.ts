import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { publishPortfolioProject } from '@/lib/cms/portfolio';
import { revalidatePath } from 'next/cache';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req, ['super_admin']);
    const { id } = await params;
    const projectId = parseInt(id, 10);

    const body = await req.json();
    const { concurrencyToken } = body;

    if (!concurrencyToken) {
      return NextResponse.json(
        { error: 'A concurrencyToken is required for publishing' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const result = publishPortfolioProject(projectId, concurrencyToken, user.id, ipAddress);

    // Revalidate public routes
    revalidatePath('/', 'page');
    revalidatePath('/portfolio', 'page');

    return NextResponse.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes('CONCURRENCY_CONFLICT')) {
      return NextResponse.json({ error: err.message, code: 'CONCURRENCY_CONFLICT' }, { status: 409 });
    }
    return handleAuthError(err);
  }
}
