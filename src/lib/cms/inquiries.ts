import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';

export interface ContactInquiryCreatePayload {
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  serviceInterest: string;
  budgetTier?: string;
  message: string;
}

export interface ContactInquiryItem {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service_interest: string;
  budget_tier: string | null;
  message: string;
  status: 'new' | 'in_review' | 'responded' | 'archived';
  internal_notes: string | null;
  created_at: string;
}

/**
 * Validates and records a new public contact inquiry into SQLite.
 */
export function createInquiry(payload: ContactInquiryCreatePayload | any, ipAddress: string) {
  return runImmediateTransaction(() => {
    const fullName = (payload.fullName || payload.full_name || payload.name)?.trim();
    if (!fullName || fullName.length < 2) {
      throw new Error('INVALID_INPUT: MISSING_REQUIRED_FIELDS: Full Name is required and must be at least 2 characters.');
    }
    if (fullName.length > 150) {
      throw new Error('INVALID_INPUT: INPUT_TOO_LONG: Full Name cannot exceed 150 characters.');
    }

    const email = payload.email?.trim().toLowerCase();
    if (!email) {
      throw new Error('INVALID_INPUT: MISSING_REQUIRED_FIELDS: Email address is required.');
    }
    if (email.length > 254) {
      throw new Error('INVALID_INPUT: INPUT_TOO_LONG: Email address cannot exceed 254 characters.');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error('INVALID_INPUT: INVALID_EMAIL: Please provide a valid email address.');
    }

    const message = payload.message?.trim();
    if (!message || message.length < 5) {
      throw new Error('INVALID_INPUT: MISSING_REQUIRED_FIELDS: Message must be at least 5 characters.');
    }
    if (message.length > 5000) {
      throw new Error('INVALID_INPUT: INPUT_TOO_LONG: Message cannot exceed 5000 characters.');
    }

    // Duplicate detection within 60 seconds
    const duplicate = sqlite.prepare(`
      SELECT id FROM contact_inquiries
      WHERE email = ? AND message = ? AND created_at > datetime('now', '-60 seconds')
    `).get(email, message);
    if (duplicate) {
      throw new Error('INVALID_INPUT: DUPLICATE_SUBMISSION: An identical inquiry was already received moments ago.');
    }

    const phone = payload.phone?.trim() || null;
    const company = payload.company?.trim() || 'Individual';
    const serviceInterest = (payload.serviceInterest || payload.service_interest || payload.subject)?.trim() || 'General Inquiry';
    const budgetTier = (payload.budgetTier || payload.budget_tier)?.trim() || null;
    const now = new Date().toISOString();

    const info = sqlite.prepare(`
      INSERT INTO contact_inquiries (
        full_name, email, phone, company, service_interest, budget_tier, message,
        status, internal_notes, created_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        'new', NULL, ?
      )
    `).run(
      fullName,
      email,
      phone,
      company,
      serviceInterest,
      budgetTier,
      message,
      now
    );

    const insertedId = info.lastInsertRowid as number;
    const insertedRow = sqlite.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(insertedId) as any;

    return {
      success: true,
      inquiryId: insertedId,
      id: insertedId,
      inquiry: insertedRow,
      message: 'Your inquiry has been successfully transmitted to Nexilanka International consultants.',
    };
  });
}

/**
 * Returns all inquiries with filtering, search, and pagination for admin inbox.
 */
export function getAllInquiriesAdmin(options: {
  search?: string;
  status?: string;
  service?: string;
  page?: number;
  limit?: number;
} = {}) {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 20));
  const offset = (page - 1) * limit;

  let whereClauses: string[] = [];
  let params: any[] = [];

  if (options.search && options.search.trim()) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    whereClauses.push('(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(company) LIKE ? OR LOWER(message) LIKE ?)');
    params.push(q, q, q, q);
  }

  if (options.status && options.status !== 'all') {
    whereClauses.push('status = ?');
    params.push(options.status);
  }

  if (options.service && options.service !== 'all') {
    whereClauses.push('service_interest = ?');
    params.push(options.service);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const totalRow = sqlite.prepare(`
    SELECT COUNT(*) as total
    FROM contact_inquiries
    ${whereSql}
  `).get(...params) as any;

  const total = totalRow?.total || 0;

  const items = sqlite.prepare(`
    SELECT *
    FROM contact_inquiries
    ${whereSql}
    ORDER BY id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset) as ContactInquiryItem[];

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Retrieves a single inquiry by ID.
 */
export function getInquiryByIdAdmin(id: number): ContactInquiryItem | null {
  const row = sqlite.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(id) as ContactInquiryItem | undefined;
  return row || null;
}

/**
 * Updates an inquiry's status and/or internal administrative notes.
 */
export function updateInquiryStatus(
  id: number,
  status: 'new' | 'in_review' | 'responded' | 'archived',
  internalNotes: string | undefined,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(id) as any;
    if (!existing) {
      throw new Error('NOT_FOUND: Inquiry not found.');
    }

    const notesToSave = internalNotes !== undefined ? internalNotes.trim() : existing.internal_notes;

    sqlite.prepare(`
      UPDATE contact_inquiries SET
        status = ?,
        internal_notes = ?
      WHERE id = ?
    `).run(status, notesToSave, id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'update_inquiry_status', 'contact_inquiry', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ fromStatus: existing.status, toStatus: status, hasNotes: !!notesToSave }),
      ipAddress,
      now
    );

    return getInquiryByIdAdmin(id);
  });
}

/**
 * Deletes an inquiry. Permitted for super_admin.
 */
export function deleteInquiry(id: number, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(id) as any;
    if (!existing) {
      throw new Error('NOT_FOUND: Inquiry not found.');
    }

    sqlite.prepare('DELETE FROM contact_inquiries WHERE id = ?').run(id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'delete_inquiry', 'contact_inquiry', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ fullName: existing.full_name, email: existing.email }),
      ipAddress,
      now
    );

    return { success: true, deletedId: id };
  });
}

/**
 * Computes high-level inquiry inbox metrics.
 */
export function getInquiryMetrics() {
  const total = (sqlite.prepare('SELECT COUNT(*) as c FROM contact_inquiries').get() as any)?.c || 0;
  const newCount = (sqlite.prepare("SELECT COUNT(*) as c FROM contact_inquiries WHERE status = 'new'").get() as any)?.c || 0;
  const inReviewCount = (sqlite.prepare("SELECT COUNT(*) as c FROM contact_inquiries WHERE status = 'in_review'").get() as any)?.c || 0;
  const respondedCount = (sqlite.prepare("SELECT COUNT(*) as c FROM contact_inquiries WHERE status = 'responded'").get() as any)?.c || 0;
  const archivedCount = (sqlite.prepare("SELECT COUNT(*) as c FROM contact_inquiries WHERE status = 'archived'").get() as any)?.c || 0;

  return {
    total,
    newCount,
    inReviewCount,
    respondedCount,
    archivedCount,
  };
}
