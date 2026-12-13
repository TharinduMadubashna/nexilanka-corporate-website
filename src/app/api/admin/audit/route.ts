import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { sqlite } from '@/lib/db/client';

export const dynamic = 'force-dynamic';

/**
 * Super Admin Security Audit Trail API.
 * Strictly restricted to users with role 'super_admin'.
 * Provides paginated, searchable access to immutable system audit logs.
 */
export async function GET(req: NextRequest) {
  try {
    // 1. Enforce Super Admin role authorization
    const user = await requireAuth(req, ['super_admin']);

    // 2. Parse query parameters
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '25', 10) || 25));
    const offset = (page - 1) * limit;

    const actionType = searchParams.get('actionType')?.trim();
    const entityType = searchParams.get('entityType')?.trim();
    const search = searchParams.get('search')?.trim();
    const startDate = searchParams.get('startDate')?.trim();
    const endDate = searchParams.get('endDate')?.trim();

    // 3. Build dynamic query clauses safely with parameter bindings
    const whereConditions: string[] = [];
    const queryParams: any[] = [];

    if (actionType) {
      whereConditions.push('l.action_type = ?');
      queryParams.push(actionType);
    }

    if (entityType) {
      whereConditions.push('l.entity_type = ?');
      queryParams.push(entityType);
    }

    if (search) {
      whereConditions.push('(l.details LIKE ? OR u.username LIKE ? OR l.ip_address LIKE ?)');
      const searchWildcard = `%${search}%`;
      queryParams.push(searchWildcard, searchWildcard, searchWildcard);
    }

    if (startDate) {
      whereConditions.push('l.created_at >= ?');
      queryParams.push(startDate);
    }

    if (endDate) {
      whereConditions.push('l.created_at <= ?');
      queryParams.push(endDate);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // 4. Count total matching records
    const countSql = `
      SELECT COUNT(*) as total
      FROM admin_audit_logs l
      LEFT JOIN admin_users u ON l.user_id = u.id
      ${whereClause}
    `;
    const countRow = sqlite.prepare(countSql).get(...queryParams) as { total: number };
    const total = countRow?.total || 0;
    const totalPages = Math.ceil(total / limit) || 1;

    // 5. Query paginated logs with user attribution
    const dataSql = `
      SELECT 
        l.id,
        l.user_id as userId,
        l.action_type as actionType,
        l.entity_type as entityType,
        l.entity_id as entityId,
        l.details,
        l.ip_address as ipAddress,
        l.created_at as createdAt,
        u.username,
        u.full_name as fullName,
        u.role as userRole
      FROM admin_audit_logs l
      LEFT JOIN admin_users u ON l.user_id = u.id
      ${whereClause}
      ORDER BY l.id DESC
      LIMIT ? OFFSET ?
    `;

    const logs = sqlite.prepare(dataSql).all(...queryParams, limit, offset);

    return NextResponse.json({
      success: true,
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (err: any) {
    return handleAuthError(err);
  }
}

/**
 * Immutable Audit Guard: Reject all non-GET mutation methods with HTTP 405 Method Not Allowed.
 */
function rejectMutation() {
  return NextResponse.json(
    {
      error: 'METHOD_NOT_ALLOWED: Audit logs are strictly immutable and cannot be modified or deleted',
      code: 'METHOD_NOT_ALLOWED',
    },
    { status: 405, headers: { Allow: 'GET' } }
  );
}

export async function POST() {
  return rejectMutation();
}

export async function PUT() {
  return rejectMutation();
}

export async function PATCH() {
  return rejectMutation();
}

export async function DELETE() {
  return rejectMutation();
}
