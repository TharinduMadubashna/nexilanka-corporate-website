import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import crypto from 'crypto';

export interface SectionDraftPayload {
  badgeText?: string | null;
  heading: string;
  subheading?: string | null;
  contentBody?: string | null;
  primaryCtaLabel?: string | null;
  primaryCtaUrl?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaUrl?: string | null;
  customStyles?: string | null;
  displayOrder?: number;
  isVisible?: number;
}

export interface CanonicalPageSectionSnapshot {
  _schemaVersion: number;
  entityType: 'page_section';
  entityId: number;
  badgeText: string | null;
  heading: string;
  subheading: string | null;
  contentBody: string | null;
  primaryCtaLabel: string | null;
  primaryCtaUrl: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaUrl: string | null;
  customStyles: string | null;
  displayOrder: number;
  isVisible: number;
  snapshottedAt: string;
}

export function validateAndParseSectionSnapshot(
  rawJson: string,
  expectedSectionId: number
): CanonicalPageSectionSnapshot {
  let parsed: any;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err: any) {
    throw new Error(`MALFORMED_SNAPSHOT_JSON: ${err.message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_SNAPSHOT_SCHEMA: Snapshot must be a non-null object');
  }

  if (parsed._schemaVersion !== 1) {
    throw new Error(`UNSUPPORTED_SNAPSHOT_VERSION: Expected 1, got ${parsed._schemaVersion}`);
  }

  if (parsed.entityType !== 'page_section' || parsed.entityId !== expectedSectionId) {
    throw new Error(`ENTITY_ID_MISMATCH: Snapshot belongs to section ${parsed.entityId}, cannot restore into ${expectedSectionId}`);
  }

  if (typeof parsed.heading !== 'string' || parsed.heading.trim() === '') {
    throw new Error('INVALID_SNAPSHOT_FIELD: heading is required and must be non-empty');
  }

  return parsed as CanonicalPageSectionSnapshot;
}

/**
 * Updates draft content with Optimistic Concurrency Control (OCC).
 */
export function updateSectionDraft(
  sectionId: number,
  payload: SectionDraftPayload,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction((tx) => {
    const current = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(sectionId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Page section not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Content has been modified by another administrator. Please reload before saving.');
    }

    const newConcurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE page_sections
      SET draft_badge_text = ?,
          draft_heading = ?,
          draft_subheading = ?,
          draft_content_body = ?,
          draft_primary_cta_label = ?,
          draft_primary_cta_url = ?,
          draft_secondary_cta_label = ?,
          draft_secondary_cta_url = ?,
          draft_custom_styles = ?,
          draft_display_order = COALESCE(?, draft_display_order),
          draft_is_visible = COALESCE(?, draft_is_visible),
          has_unpublished_changes = 1,
          concurrency_token = ?,
          draft_updated_at = ?,
          draft_updated_by = ?
      WHERE id = ?
    `).run(
      payload.badgeText !== undefined ? payload.badgeText : current.draft_badge_text,
      payload.heading.trim(),
      payload.subheading !== undefined ? payload.subheading : current.draft_subheading,
      payload.contentBody !== undefined ? payload.contentBody : current.draft_content_body,
      payload.primaryCtaLabel !== undefined ? payload.primaryCtaLabel : current.draft_primary_cta_label,
      payload.primaryCtaUrl !== undefined ? payload.primaryCtaUrl : current.draft_primary_cta_url,
      payload.secondaryCtaLabel !== undefined ? payload.secondaryCtaLabel : current.draft_secondary_cta_label,
      payload.secondaryCtaUrl !== undefined ? payload.secondaryCtaUrl : current.draft_secondary_cta_url,
      payload.customStyles !== undefined ? payload.customStyles : current.draft_custom_styles,
      payload.displayOrder,
      payload.isVisible,
      newConcurrencyToken,
      now,
      adminUserId,
      sectionId
    );

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'UPDATE_DRAFT', 'page_section', ?, ?, ?)
    `).run(adminUserId, String(sectionId), `Draft updated for section '${current.section_key}' (Token: ${newConcurrencyToken})`, ipAddress);

    return { success: true, newConcurrencyToken };
  });
}

/**
 * Publishes draft content atomically to published columns with OCC and automatic revision snapshotting.
 */
export function publishSection(
  sectionId: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction((tx) => {
    const current = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(sectionId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Page section not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Content has been modified by another administrator. Please reload before publishing.');
    }

    // 1. Determine next version number
    const maxVerRow = sqlite.prepare(
      "SELECT COALESCE(MAX(version_number), 0) as maxVer FROM content_revisions WHERE entity_type = 'page_section' AND entity_id = ?"
    ).get(sectionId) as { maxVer: number };
    const nextVersion = maxVerRow.maxVer + 1;

    // 2. Create canonical snapshot of current published state
    const nowIso = new Date().toISOString();
    const snapshot: CanonicalPageSectionSnapshot = {
      _schemaVersion: 1,
      entityType: 'page_section',
      entityId: sectionId,
      badgeText: current.published_badge_text,
      heading: current.published_heading,
      subheading: current.published_subheading,
      contentBody: current.published_content_body,
      primaryCtaLabel: current.published_primary_cta_label,
      primaryCtaUrl: current.published_primary_cta_url,
      secondaryCtaLabel: current.published_secondary_cta_label,
      secondaryCtaUrl: current.published_secondary_cta_url,
      customStyles: current.published_custom_styles,
      displayOrder: current.published_display_order,
      isVisible: current.published_is_visible,
      snapshottedAt: nowIso,
    };

    sqlite.prepare(`
      INSERT INTO content_revisions (entity_type, entity_id, version_number, data_snapshot, reason, changed_by)
      VALUES ('page_section', ?, ?, ?, 'MANUAL_PUBLISH', ?)
    `).run(sectionId, nextVersion, JSON.stringify(snapshot), adminUserId);

    // 3. Promote draft to published
    const newConcurrencyToken = crypto.randomUUID();
    sqlite.prepare(`
      UPDATE page_sections
      SET published_badge_text = draft_badge_text,
          published_heading = draft_heading,
          published_subheading = draft_subheading,
          published_content_body = draft_content_body,
          published_primary_cta_label = draft_primary_cta_label,
          published_primary_cta_url = draft_primary_cta_url,
          published_secondary_cta_label = draft_secondary_cta_label,
          published_secondary_cta_url = draft_secondary_cta_url,
          published_custom_styles = draft_custom_styles,
          published_display_order = draft_display_order,
          published_is_visible = draft_is_visible,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          last_published_at = ?,
          last_published_by = ?
      WHERE id = ?
    `).run(newConcurrencyToken, nowIso, adminUserId, sectionId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'PUBLISH', 'page_section', ?, ?, ?)
    `).run(adminUserId, String(sectionId), `Published section '${current.section_key}' as Version ${nextVersion}`, ipAddress);

    return { success: true, versionNumber: nextVersion, newConcurrencyToken };
  });
}

/**
 * Discards unpublished draft changes, reverting draft columns to match currently published data.
 */
export function discardSectionDraft(
  sectionId: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction((tx) => {
    const current = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(sectionId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Page section not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Content has been modified by another administrator.');
    }

    const newConcurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE page_sections
      SET draft_badge_text = published_badge_text,
          draft_heading = published_heading,
          draft_subheading = published_subheading,
          draft_content_body = published_content_body,
          draft_primary_cta_label = published_primary_cta_label,
          draft_primary_cta_url = published_primary_cta_url,
          draft_secondary_cta_label = published_secondary_cta_label,
          draft_secondary_cta_url = published_secondary_cta_url,
          draft_custom_styles = published_custom_styles,
          draft_display_order = published_display_order,
          draft_is_visible = published_is_visible,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          draft_updated_at = ?,
          draft_updated_by = ?
      WHERE id = ?
    `).run(newConcurrencyToken, now, adminUserId, sectionId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DISCARD_DRAFT', 'page_section', ?, ?, ?)
    `).run(adminUserId, String(sectionId), `Discarded drafts for section '${current.section_key}'`, ipAddress);

    return { success: true, newConcurrencyToken };
  });
}

/**
 * Rollback workflow: Restores published and draft columns from a validated historical snapshot.
 */
export function rollbackSection(
  sectionId: number,
  targetVersionNumber: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction((tx) => {
    const current = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(sectionId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Page section not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Content was modified by another administrator.');
    }

    // 1. Fetch historical revision
    const targetRevision = sqlite.prepare(`
      SELECT * FROM content_revisions 
      WHERE entity_type = 'page_section' AND entity_id = ? AND version_number = ?
    `).get(sectionId, targetVersionNumber) as any;

    if (!targetRevision) {
      throw new Error(`REVISION_NOT_FOUND: Version ${targetVersionNumber} does not exist`);
    }

    const snapshot = validateAndParseSectionSnapshot(targetRevision.data_snapshot, sectionId);

    // 2. Snapshot current state before rollback
    const maxVerRow = sqlite.prepare(
      "SELECT COALESCE(MAX(version_number), 0) as maxVer FROM content_revisions WHERE entity_type = 'page_section' AND entity_id = ?"
    ).get(sectionId) as { maxVer: number };
    const preRollbackVersion = maxVerRow.maxVer + 1;
    const nowIso = new Date().toISOString();

    const currentSnapshot: CanonicalPageSectionSnapshot = {
      _schemaVersion: 1,
      entityType: 'page_section',
      entityId: sectionId,
      badgeText: current.published_badge_text,
      heading: current.published_heading,
      subheading: current.published_subheading,
      contentBody: current.published_content_body,
      primaryCtaLabel: current.published_primary_cta_label,
      primaryCtaUrl: current.published_primary_cta_url,
      secondaryCtaLabel: current.published_secondary_cta_label,
      secondaryCtaUrl: current.published_secondary_cta_url,
      customStyles: current.published_custom_styles,
      displayOrder: current.published_display_order,
      isVisible: current.published_is_visible,
      snapshottedAt: nowIso,
    };

    sqlite.prepare(`
      INSERT INTO content_revisions (entity_type, entity_id, version_number, data_snapshot, reason, changed_by)
      VALUES ('page_section', ?, ?, ?, 'PRE_ROLLBACK_BACKUP', ?)
    `).run(sectionId, preRollbackVersion, JSON.stringify(currentSnapshot), adminUserId);

    // 3. Restore published AND synchronize draft from snapshot
    const newConcurrencyToken = crypto.randomUUID();

    sqlite.prepare(`
      UPDATE page_sections
      SET published_badge_text = ?,
          published_heading = ?,
          published_subheading = ?,
          published_content_body = ?,
          published_primary_cta_label = ?,
          published_primary_cta_url = ?,
          published_secondary_cta_label = ?,
          published_secondary_cta_url = ?,
          published_custom_styles = ?,
          published_display_order = ?,
          published_is_visible = ?,
          draft_badge_text = ?,
          draft_heading = ?,
          draft_subheading = ?,
          draft_content_body = ?,
          draft_primary_cta_label = ?,
          draft_primary_cta_url = ?,
          draft_secondary_cta_label = ?,
          draft_secondary_cta_url = ?,
          draft_custom_styles = ?,
          draft_display_order = ?,
          draft_is_visible = ?,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          last_published_at = ?,
          last_published_by = ?
      WHERE id = ?
    `).run(
      snapshot.badgeText,
      snapshot.heading,
      snapshot.subheading,
      snapshot.contentBody,
      snapshot.primaryCtaLabel,
      snapshot.primaryCtaUrl,
      snapshot.secondaryCtaLabel,
      snapshot.secondaryCtaUrl,
      snapshot.customStyles,
      snapshot.displayOrder,
      snapshot.isVisible,
      // Drafts synchronized:
      snapshot.badgeText,
      snapshot.heading,
      snapshot.subheading,
      snapshot.contentBody,
      snapshot.primaryCtaLabel,
      snapshot.primaryCtaUrl,
      snapshot.secondaryCtaLabel,
      snapshot.secondaryCtaUrl,
      snapshot.customStyles,
      snapshot.displayOrder,
      snapshot.isVisible,
      newConcurrencyToken,
      nowIso,
      adminUserId,
      sectionId
    );

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'ROLLBACK', 'page_section', ?, ?, ?)
    `).run(adminUserId, String(sectionId), `Rolled back section '${current.section_key}' to Version ${targetVersionNumber}`, ipAddress);

    return { success: true, rolledBackToVersion: targetVersionNumber, newConcurrencyToken };
  });
}

/**
 * Returns revision history for a section.
 */
export function getSectionRevisions(sectionId: number) {
  return sqlite.prepare(`
    SELECT r.id, r.version_number, r.data_snapshot, r.reason, r.created_at, u.username as changed_by_name
    FROM content_revisions r
    LEFT JOIN admin_users u ON r.changed_by = u.id
    WHERE r.entity_type = 'page_section' AND r.entity_id = ?
    ORDER BY r.version_number DESC
  `).all(sectionId) as any[];
}

export { validateAndParseStatsCounter, DEFAULT_STATS_COUNTER_METRICS } from './statsValidator';
export type { StatMetricItem } from './statsValidator';

/**
 * Convenience parser for section content body when rendering stats counter (DEF-04).
 */
export function parseStatsCounter(rawBody: string | null | undefined) {
  const { validateAndParseStatsCounter } = require('./statsValidator');
  return validateAndParseStatsCounter(rawBody);
}
