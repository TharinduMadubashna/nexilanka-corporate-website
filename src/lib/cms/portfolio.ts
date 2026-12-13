import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import crypto from 'crypto';

export interface PortfolioProjectDraftPayload {
  category?: string;
  serviceCode?: string;
  accentColor?: string;
  mockupPreset?: string;
  title: string;
  tagline: string;
  description: string;
  badgeLabel?: string;
  tags: string[] | string;
  deliverables: string[] | string;
  stats?: Array<{ label: string; value: string }> | string;
  displayOrder?: number;
  isVisible?: number;
}

export interface PortfolioProjectCreatePayload extends PortfolioProjectDraftPayload {
  projectCode: string;
}

function normalizeJsonArray(val: any): string {
  if (!val) return '[]';
  if (Array.isArray(val)) return JSON.stringify(val);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return JSON.stringify(parsed);
    } catch {
      const items = val.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
      return JSON.stringify(items);
    }
  }
  return '[]';
}

function normalizeStats(val: any): string {
  if (!val) return '[]';
  if (Array.isArray(val)) return JSON.stringify(val);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return JSON.stringify(parsed);
    } catch {
      return '[]';
    }
  }
  return '[]';
}

/**
 * Returns all portfolio projects for admin management.
 */
export function getAllPortfolioProjectsAdmin() {
  const rows = sqlite.prepare(`
    SELECT * FROM portfolio_projects
    ORDER BY draft_display_order ASC, id ASC
  `).all() as any[];

  return rows.map((r) => ({
    ...r,
    published_tags: JSON.parse(r.published_tags || '[]'),
    published_deliverables: JSON.parse(r.published_deliverables || '[]'),
    published_stats: JSON.parse(r.published_stats || '[]'),
    draft_tags: JSON.parse(r.draft_tags || '[]'),
    draft_deliverables: JSON.parse(r.draft_deliverables || '[]'),
    draft_stats: JSON.parse(r.draft_stats || '[]'),
  }));
}

/**
 * Returns a single portfolio project by ID.
 */
export function getPortfolioProjectByIdAdmin(id: number) {
  const row = sqlite.prepare('SELECT * FROM portfolio_projects WHERE id = ?').get(id) as any;
  if (!row) return null;

  return {
    ...row,
    published_tags: JSON.parse(row.published_tags || '[]'),
    published_deliverables: JSON.parse(row.published_deliverables || '[]'),
    published_stats: JSON.parse(row.published_stats || '[]'),
    draft_tags: JSON.parse(row.draft_tags || '[]'),
    draft_deliverables: JSON.parse(row.draft_deliverables || '[]'),
    draft_stats: JSON.parse(row.draft_stats || '[]'),
  };
}

/**
 * Creates a new portfolio project.
 */
export function createPortfolioProject(payload: PortfolioProjectCreatePayload, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const projectCode = payload.projectCode.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!projectCode) throw new Error('INVALID_PROJECT_CODE: Project code cannot be empty');

    const existing = sqlite.prepare('SELECT id FROM portfolio_projects WHERE project_code = ?').get(projectCode);
    if (existing) throw new Error(`DUPLICATE_PROJECT_CODE: Project code '${projectCode}' already exists`);

    const category = payload.category?.trim() || 'Web Development';
    const serviceCode = payload.serviceCode?.trim() || 'web-development';
    const accentColor = payload.accentColor?.trim() || '#004B7A';
    const mockupPreset = payload.mockupPreset?.trim() || 'browser';
    const badgeLabel = payload.badgeLabel?.trim() || 'Concept Demo';

    const tagsJson = normalizeJsonArray(payload.tags);
    const deliverablesJson = normalizeJsonArray(payload.deliverables);
    const statsJson = normalizeStats(payload.stats);

    const concurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();
    const displayOrder = payload.displayOrder ?? 0;
    const isVisible = payload.isVisible ?? 1;

    const info = sqlite.prepare(`
      INSERT INTO portfolio_projects (
        project_code, category, service_code, accent_color, mockup_preset,
        published_title, published_tagline, published_description, published_badge_label,
        published_tags, published_deliverables, published_stats, published_display_order, published_is_visible,
        draft_title, draft_tagline, draft_description, draft_badge_label,
        draft_tags, draft_deliverables, draft_stats, draft_display_order, draft_is_visible,
        concurrency_token, has_unpublished_changes, last_published_at, draft_updated_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, 0, ?, ?
      )
    `).run(
      projectCode,
      category,
      serviceCode,
      accentColor,
      mockupPreset,
      payload.title.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      badgeLabel,
      tagsJson,
      deliverablesJson,
      statsJson,
      displayOrder,
      isVisible,
      payload.title.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      badgeLabel,
      tagsJson,
      deliverablesJson,
      statsJson,
      displayOrder,
      isVisible,
      concurrencyToken,
      now,
      now
    );

    const newId = Number(info.lastInsertRowid);

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'create', 'portfolio_project', ?, ?, ?, ?)
    `).run(
      adminUserId,
      newId,
      JSON.stringify({ projectCode, title: payload.title }),
      ipAddress,
      now
    );

    return getPortfolioProjectByIdAdmin(newId);
  });
}

/**
 * Updates draft content of a portfolio project with OCC validation.
 */
export function updatePortfolioProjectDraft(
  id: number,
  payload: Partial<PortfolioProjectDraftPayload>,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM portfolio_projects WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Portfolio project not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Portfolio project was modified by another session. Please reload.');
    }

    const title = payload.title !== undefined ? payload.title.trim() : existing.draft_title;
    const tagline = payload.tagline !== undefined ? payload.tagline.trim() : existing.draft_tagline;
    const description = payload.description !== undefined ? payload.description.trim() : existing.draft_description;
    const badgeLabel = payload.badgeLabel !== undefined ? payload.badgeLabel.trim() : existing.draft_badge_label;
    const category = payload.category !== undefined ? payload.category.trim() : existing.category;
    const serviceCode = payload.serviceCode !== undefined ? payload.serviceCode.trim() : existing.service_code;
    const accentColor = payload.accentColor !== undefined ? payload.accentColor.trim() : existing.accent_color;
    const mockupPreset = payload.mockupPreset !== undefined ? payload.mockupPreset.trim() : existing.mockup_preset;
    const tagsJson = payload.tags !== undefined ? normalizeJsonArray(payload.tags) : existing.draft_tags;
    const deliverablesJson = payload.deliverables !== undefined ? normalizeJsonArray(payload.deliverables) : existing.draft_deliverables;
    const statsJson = payload.stats !== undefined ? normalizeStats(payload.stats) : existing.draft_stats;
    const displayOrder = payload.displayOrder !== undefined ? payload.displayOrder : existing.draft_display_order;
    const isVisible = payload.isVisible !== undefined ? payload.isVisible : existing.draft_is_visible;

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE portfolio_projects SET
        category = ?,
        service_code = ?,
        accent_color = ?,
        mockup_preset = ?,
        draft_title = ?,
        draft_tagline = ?,
        draft_description = ?,
        draft_badge_label = ?,
        draft_tags = ?,
        draft_deliverables = ?,
        draft_stats = ?,
        draft_display_order = ?,
        draft_is_visible = ?,
        concurrency_token = ?,
        has_unpublished_changes = 1,
        draft_updated_at = ?
      WHERE id = ?
    `).run(
      category,
      serviceCode,
      accentColor,
      mockupPreset,
      title,
      tagline,
      description,
      badgeLabel,
      tagsJson,
      deliverablesJson,
      statsJson,
      displayOrder,
      isVisible,
      nextToken,
      now,
      id
    );

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'update_draft', 'portfolio_project', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ changes: Object.keys(payload) }),
      ipAddress,
      now
    );

    return getPortfolioProjectByIdAdmin(id);
  });
}

/**
 * Publishes draft changes to the live site.
 */
export function publishPortfolioProject(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM portfolio_projects WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Portfolio project not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Portfolio project was modified by another session. Please reload.');
    }

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE portfolio_projects SET
        published_title = draft_title,
        published_tagline = draft_tagline,
        published_description = draft_description,
        published_badge_label = draft_badge_label,
        published_tags = draft_tags,
        published_deliverables = draft_deliverables,
        published_stats = draft_stats,
        published_display_order = draft_display_order,
        published_is_visible = draft_is_visible,
        has_unpublished_changes = 0,
        concurrency_token = ?,
        last_published_at = ?
      WHERE id = ?
    `).run(nextToken, now, id);

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'publish', 'portfolio_project', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ publishedTitle: existing.draft_title }),
      ipAddress,
      now
    );

    return getPortfolioProjectByIdAdmin(id);
  });
}

/**
 * Discards draft changes, resetting draft columns to published values.
 */
export function discardPortfolioProjectDraft(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM portfolio_projects WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Portfolio project not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Portfolio project was modified by another session. Please reload.');
    }

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE portfolio_projects SET
        draft_title = published_title,
        draft_tagline = published_tagline,
        draft_description = published_description,
        draft_badge_label = published_badge_label,
        draft_tags = published_tags,
        draft_deliverables = published_deliverables,
        draft_stats = published_stats,
        draft_display_order = published_display_order,
        draft_is_visible = published_is_visible,
        has_unpublished_changes = 0,
        concurrency_token = ?,
        draft_updated_at = ?
      WHERE id = ?
    `).run(nextToken, now, id);

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'discard_draft', 'portfolio_project', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ action: 'discard_draft' }),
      ipAddress,
      now
    );

    return getPortfolioProjectByIdAdmin(id);
  });
}

/**
 * Deletes a portfolio project.
 */
export function deletePortfolioProject(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM portfolio_projects WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Portfolio project not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Portfolio project was modified by another session. Please reload.');
    }

    sqlite.prepare('DELETE FROM portfolio_projects WHERE id = ?').run(id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'delete', 'portfolio_project', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ projectCode: existing.project_code, title: existing.published_title }),
      ipAddress,
      now
    );

    return { success: true, deletedId: id };
  });
}
