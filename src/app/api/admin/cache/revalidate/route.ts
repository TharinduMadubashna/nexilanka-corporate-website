import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';
import { revalidatePath } from 'next/cache';

export async function POST(req: NextRequest) {
  try {
    // Only super_admin is authorized to trigger global cache purges
    const user = await requireAuth(req, ['super_admin']);
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    // Revalidate primary public routes
    revalidatePath('/', 'layout');

    // Audit log the purge action
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'CACHE_PURGE', 'system_cache', 'global_isr', 'Manual ISR cache revalidation executed across all public routes', ?)
    `).run(user.id, ipAddress);

    return NextResponse.json({
      success: true,
      purgedBy: user.username,
      purgedAt: new Date().toISOString(),
      message: 'Global ISR cache revalidation triggered successfully',
    });
  } catch (err) {
    return handleAuthError(err);
  }
}
