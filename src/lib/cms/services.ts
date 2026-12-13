import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import crypto from 'crypto';

export interface ServiceDraftPayload {
  iconName?: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  subServices: string[] | string;
  features: string[] | string;
  displayOrder?: number;
  isVisible?: number;
}

export interface ServiceCreatePayload {
  serviceCode: string;
  iconName?: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  subServices: string[] | string;
  features: string[] | string;
  displayOrder?: number;
  isVisible?: number;
}

function normalizeJsonArray(val: string[] | string | undefined | null): string {
  if (!val) return '[]';
  if (Array.isArray(val)) return JSON.stringify(val);
  try {
    const parsed = JSON.parse(val);
    if (Array.isArray(parsed)) return JSON.stringify(parsed);
  } catch {
    // If it's a comma-separated or newline string, split it
    const items = val.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
    return JSON.stringify(items);
  }
  return '[]';
}

/**
 * Returns all services for admin management, including package count.
 */
export function getAllServicesAdmin() {
  const rows = sqlite.prepare(`
    SELECT 
      s.*,
      (SELECT COUNT(*) FROM pricing_packages p WHERE p.service_id = s.id) as package_count
    FROM services s
    ORDER BY s.draft_display_order ASC, s.id ASC
  `).all() as any[];

  return rows.map((r) => ({
    ...r,
    published_sub_services: JSON.parse(r.published_sub_services || '[]'),
    published_features: JSON.parse(r.published_features || '[]'),
    draft_sub_services: JSON.parse(r.draft_sub_services || '[]'),
    draft_features: JSON.parse(r.draft_features || '[]'),
  }));
}

/**
 * Returns a single service by ID with its pricing packages.
 */
export function getServiceByIdAdmin(id: number) {
  const service = sqlite.prepare('SELECT * FROM services WHERE id = ?').get(id) as any;
  if (!service) return null;

  const packages = sqlite.prepare(`
    SELECT * FROM pricing_packages 
    WHERE service_id = ? 
    ORDER BY draft_display_order ASC, id ASC
  `).all(id) as any[];

  return {
    ...service,
    published_sub_services: JSON.parse(service.published_sub_services || '[]'),
    published_features: JSON.parse(service.published_features || '[]'),
    draft_sub_services: JSON.parse(service.draft_sub_services || '[]'),
    draft_features: JSON.parse(service.draft_features || '[]'),
    packages: packages.map((p) => ({
      ...p,
      published_features: JSON.parse(p.published_features || '[]'),
      draft_features: JSON.parse(p.draft_features || '[]'),
    })),
  };
}

/**
 * Creates a new service.
 */
export function createService(payload: ServiceCreatePayload, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const serviceCode = payload.serviceCode.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!serviceCode) throw new Error('INVALID_SERVICE_CODE: Service code cannot be empty');

    const existing = sqlite.prepare('SELECT id FROM services WHERE service_code = ?').get(serviceCode);
    if (existing) throw new Error(`DUPLICATE_SERVICE_CODE: Service code '${serviceCode}' already exists`);

    const iconName = payload.iconName?.trim() || 'Code2';
    const subServicesJson = normalizeJsonArray(payload.subServices);
    const featuresJson = normalizeJsonArray(payload.features);
    const concurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();
    const displayOrder = payload.displayOrder ?? 0;
    const isVisible = payload.isVisible ?? 1;

    const info = sqlite.prepare(`
      INSERT INTO services (
        service_code, icon_name,
        published_title, published_short_title, published_tagline, published_description,
        published_sub_services, published_features, published_display_order, published_is_visible,
        draft_title, draft_short_title, draft_tagline, draft_description,
        draft_sub_services, draft_features, draft_display_order, draft_is_visible,
        concurrency_token, has_unpublished_changes, last_published_at, draft_updated_at
      ) VALUES (
        ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, 0, ?, ?
      )
    `).run(
      serviceCode,
      iconName,
      payload.title.trim(),
      payload.shortTitle.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      subServicesJson,
      featuresJson,
      displayOrder,
      isVisible,
      payload.title.trim(),
      payload.shortTitle.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      subServicesJson,
      featuresJson,
      displayOrder,
      isVisible,
      concurrencyToken,
      now,
      now
    );

    const newId = Number(info.lastInsertRowid);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'CREATE', 'service', ?, ?, ?)
    `).run(adminUserId, String(newId), `Created service '${payload.title}' (${serviceCode})`, ipAddress);

    return { success: true, serviceId: newId, concurrencyToken };
  });
}

/**
 * Updates draft content with OCC.
 */
export function updateServiceDraft(
  serviceId: number,
  payload: ServiceDraftPayload,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM services WHERE id = ?').get(serviceId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Service not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Service content has been modified by another administrator. Please reload before saving.');
    }

    const newConcurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    const subServicesJson = payload.subServices !== undefined 
      ? normalizeJsonArray(payload.subServices) 
      : current.draft_sub_services;
      
    const featuresJson = payload.features !== undefined 
      ? normalizeJsonArray(payload.features) 
      : current.draft_features;

    sqlite.prepare(`
      UPDATE services
      SET icon_name = COALESCE(?, icon_name),
          draft_title = ?,
          draft_short_title = ?,
          draft_tagline = ?,
          draft_description = ?,
          draft_sub_services = ?,
          draft_features = ?,
          draft_display_order = COALESCE(?, draft_display_order),
          draft_is_visible = COALESCE(?, draft_is_visible),
          has_unpublished_changes = 1,
          concurrency_token = ?,
          draft_updated_at = ?
      WHERE id = ?
    `).run(
      payload.iconName !== undefined ? payload.iconName.trim() : null,
      payload.title.trim(),
      payload.shortTitle.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      subServicesJson,
      featuresJson,
      payload.displayOrder,
      payload.isVisible,
      newConcurrencyToken,
      now,
      serviceId
    );

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'UPDATE_DRAFT', 'service', ?, ?, ?)
    `).run(adminUserId, String(serviceId), `Draft updated for service '${current.service_code}'`, ipAddress);

    return { success: true, newConcurrencyToken };
  });
}

/**
 * Deletes a service and associated pricing packages.
 */
export function deleteService(serviceId: number, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM services WHERE id = ?').get(serviceId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Service not found');

    // Delete linked pricing packages
    sqlite.prepare('DELETE FROM pricing_packages WHERE service_id = ?').run(serviceId);

    // Delete the service
    sqlite.prepare('DELETE FROM services WHERE id = ?').run(serviceId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DELETE', 'service', ?, ?, ?)
    `).run(adminUserId, String(serviceId), `Deleted service '${current.published_title}' (${current.service_code})`, ipAddress);

    return { success: true, deletedId: serviceId };
  });
}

/**
 * Publishes draft content atomically to published columns with OCC and revision snapshotting.
 */
export function publishService(
  serviceId: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM services WHERE id = ?').get(serviceId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Service not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Service content has been modified by another administrator. Please reload before publishing.');
    }

    // Determine next version
    const maxVerRow = sqlite.prepare(
      "SELECT COALESCE(MAX(version_number), 0) as maxVer FROM content_revisions WHERE entity_type = 'service' AND entity_id = ?"
    ).get(serviceId) as { maxVer: number };
    const nextVersion = maxVerRow.maxVer + 1;

    // Snapshot current published state
    const nowIso = new Date().toISOString();
    const snapshot = {
      _schemaVersion: 1,
      entityType: 'service',
      entityId: serviceId,
      serviceCode: current.service_code,
      iconName: current.icon_name,
      title: current.published_title,
      shortTitle: current.published_short_title,
      tagline: current.published_tagline,
      description: current.published_description,
      subServices: current.published_sub_services,
      features: current.published_features,
      displayOrder: current.published_display_order,
      isVisible: current.published_is_visible,
      snapshottedAt: nowIso,
    };

    sqlite.prepare(`
      INSERT INTO content_revisions (entity_type, entity_id, version_number, data_snapshot, reason, changed_by)
      VALUES ('service', ?, ?, ?, 'MANUAL_PUBLISH', ?)
    `).run(serviceId, nextVersion, JSON.stringify(snapshot), adminUserId);

    // Promote draft to published
    const newConcurrencyToken = crypto.randomUUID();
    sqlite.prepare(`
      UPDATE services
      SET published_title = draft_title,
          published_short_title = draft_short_title,
          published_tagline = draft_tagline,
          published_description = draft_description,
          published_sub_services = draft_sub_services,
          published_features = draft_features,
          published_display_order = draft_display_order,
          published_is_visible = draft_is_visible,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          last_published_at = ?
      WHERE id = ?
    `).run(newConcurrencyToken, nowIso, serviceId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'PUBLISH', 'service', ?, ?, ?)
    `).run(adminUserId, String(serviceId), `Published service '${current.service_code}' as Version ${nextVersion}`, ipAddress);

    return { success: true, versionNumber: nextVersion, newConcurrencyToken };
  });
}

/**
 * Discards unpublished draft changes, reverting draft columns to match published data.
 */
export function discardServiceDraft(
  serviceId: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM services WHERE id = ?').get(serviceId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Service not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Service content has been modified by another administrator.');
    }

    const newConcurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE services
      SET draft_title = published_title,
          draft_short_title = published_short_title,
          draft_tagline = published_tagline,
          draft_description = published_description,
          draft_sub_services = published_sub_services,
          draft_features = published_features,
          draft_display_order = published_display_order,
          draft_is_visible = published_is_visible,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          draft_updated_at = ?
      WHERE id = ?
    `).run(newConcurrencyToken, now, serviceId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DISCARD_DRAFT', 'service', ?, ?, ?)
    `).run(adminUserId, String(serviceId), `Discarded drafts for service '${current.service_code}'`, ipAddress);

    return { success: true, newConcurrencyToken };
  });
}
