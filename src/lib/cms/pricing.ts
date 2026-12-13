import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import crypto from 'crypto';

export interface PricingDraftPayload {
  serviceId?: number;
  packageName: string;
  priceDisplay: string;
  cadenceLabel?: string;
  badgeLabel?: string | null;
  isPopular?: number;
  description: string;
  features: string[] | string;
  displayOrder?: number;
  isVisible?: number;
  isDemoPricing?: number;
}

export interface PricingCreatePayload {
  serviceId: number;
  packageName: string;
  priceDisplay: string;
  cadenceLabel?: string;
  badgeLabel?: string | null;
  isPopular?: number;
  description: string;
  features: string[] | string;
  displayOrder?: number;
  isVisible?: number;
  isDemoPricing?: number;
}

function normalizeJsonArray(val: string[] | string | undefined | null): string {
  if (!val) return '[]';
  if (Array.isArray(val)) return JSON.stringify(val);
  try {
    const parsed = JSON.parse(val);
    if (Array.isArray(parsed)) return JSON.stringify(parsed);
  } catch {
    const items = val.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
    return JSON.stringify(items);
  }
  return '[]';
}

/**
 * Returns all pricing packages for admin management, optionally filtered by serviceId.
 */
export function getAllPricingPackagesAdmin(serviceId?: number) {
  let sql = `
    SELECT 
      p.*,
      s.published_short_title as service_title,
      s.service_code
    FROM pricing_packages p
    JOIN services s ON p.service_id = s.id
  `;
  const params: any[] = [];

  if (serviceId) {
    sql += ' WHERE p.service_id = ?';
    params.push(serviceId);
  }

  sql += ' ORDER BY s.draft_display_order ASC, p.draft_display_order ASC, p.id ASC';

  const rows = sqlite.prepare(sql).all(...params) as any[];

  return rows.map((r) => ({
    ...r,
    published_features: JSON.parse(r.published_features || '[]'),
    draft_features: JSON.parse(r.draft_features || '[]'),
  }));
}

/**
 * Returns a single pricing package by ID.
 */
export function getPricingPackageByIdAdmin(id: number) {
  const pkg = sqlite.prepare(`
    SELECT 
      p.*,
      s.published_short_title as service_title,
      s.service_code
    FROM pricing_packages p
    JOIN services s ON p.service_id = s.id
    WHERE p.id = ?
  `).get(id) as any;

  if (!pkg) return null;

  return {
    ...pkg,
    published_features: JSON.parse(pkg.published_features || '[]'),
    draft_features: JSON.parse(pkg.draft_features || '[]'),
  };
}

/**
 * Creates a new pricing package.
 */
export function createPricingPackage(payload: PricingCreatePayload, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    // Validate service exists
    const service = sqlite.prepare('SELECT id, published_title FROM services WHERE id = ?').get(payload.serviceId) as any;
    if (!service) throw new Error(`INVALID_SERVICE_ID: Service with id ${payload.serviceId} does not exist`);

    const featuresJson = normalizeJsonArray(payload.features);
    const concurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();
    const cadence = payload.cadenceLabel?.trim() || 'One-time illustrative demo pricing';
    const badge = payload.badgeLabel ? payload.badgeLabel.trim() : null;
    const isPopular = payload.isPopular ?? 0;
    const displayOrder = payload.displayOrder ?? 0;
    const isVisible = payload.isVisible ?? 1;
    const isDemoPricing = payload.isDemoPricing ?? 1;

    const info = sqlite.prepare(`
      INSERT INTO pricing_packages (
        service_id,
        published_package_name, published_price_display, published_cadence_label,
        published_badge_label, published_is_popular, published_description,
        published_features, published_display_order, published_is_visible,
        draft_package_name, draft_price_display, draft_cadence_label,
        draft_badge_label, draft_is_popular, draft_description,
        draft_features, draft_display_order, draft_is_visible,
        is_demo_pricing, concurrency_token, has_unpublished_changes, last_published_at, draft_updated_at
      ) VALUES (
        ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, 0, ?, ?
      )
    `).run(
      payload.serviceId,
      payload.packageName.trim(),
      payload.priceDisplay.trim(),
      cadence,
      badge,
      isPopular,
      payload.description.trim(),
      featuresJson,
      displayOrder,
      isVisible,
      payload.packageName.trim(),
      payload.priceDisplay.trim(),
      cadence,
      badge,
      isPopular,
      payload.description.trim(),
      featuresJson,
      displayOrder,
      isVisible,
      isDemoPricing,
      concurrencyToken,
      now,
      now
    );

    const newId = Number(info.lastInsertRowid);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'CREATE', 'pricing_package', ?, ?, ?)
    `).run(adminUserId, String(newId), `Created package '${payload.packageName}' for service '${service.published_title}'`, ipAddress);

    return { success: true, packageId: newId, concurrencyToken };
  });
}

/**
 * Updates draft content with OCC.
 */
export function updatePricingPackageDraft(
  packageId: number,
  payload: PricingDraftPayload,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM pricing_packages WHERE id = ?').get(packageId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Pricing package not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Pricing package has been modified by another administrator. Please reload before saving.');
    }

    if (payload.serviceId !== undefined) {
      const serviceExists = sqlite.prepare('SELECT id FROM services WHERE id = ?').get(payload.serviceId);
      if (!serviceExists) throw new Error(`INVALID_SERVICE_ID: Service with id ${payload.serviceId} does not exist`);
    }

    const newConcurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    const featuresJson = payload.features !== undefined
      ? normalizeJsonArray(payload.features)
      : current.draft_features;

    sqlite.prepare(`
      UPDATE pricing_packages
      SET service_id = COALESCE(?, service_id),
          draft_package_name = ?,
          draft_price_display = ?,
          draft_cadence_label = COALESCE(?, draft_cadence_label),
          draft_badge_label = ?,
          draft_is_popular = COALESCE(?, draft_is_popular),
          draft_description = ?,
          draft_features = ?,
          draft_display_order = COALESCE(?, draft_display_order),
          draft_is_visible = COALESCE(?, draft_is_visible),
          is_demo_pricing = COALESCE(?, is_demo_pricing),
          has_unpublished_changes = 1,
          concurrency_token = ?,
          draft_updated_at = ?
      WHERE id = ?
    `).run(
      payload.serviceId,
      payload.packageName.trim(),
      payload.priceDisplay.trim(),
      payload.cadenceLabel !== undefined ? payload.cadenceLabel.trim() : null,
      payload.badgeLabel !== undefined ? (payload.badgeLabel ? payload.badgeLabel.trim() : null) : current.draft_badge_label,
      payload.isPopular,
      payload.description.trim(),
      featuresJson,
      payload.displayOrder,
      payload.isVisible,
      payload.isDemoPricing,
      newConcurrencyToken,
      now,
      packageId
    );

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'UPDATE_DRAFT', 'pricing_package', ?, ?, ?)
    `).run(adminUserId, String(packageId), `Draft updated for package '${payload.packageName || current.draft_package_name}'`, ipAddress);

    return { success: true, newConcurrencyToken };
  });
}

/**
 * Deletes a pricing package.
 */
export function deletePricingPackage(packageId: number, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM pricing_packages WHERE id = ?').get(packageId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Pricing package not found');

    sqlite.prepare('DELETE FROM pricing_packages WHERE id = ?').run(packageId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DELETE', 'pricing_package', ?, ?, ?)
    `).run(adminUserId, String(packageId), `Deleted package '${current.published_package_name}' (ID: ${packageId})`, ipAddress);

    return { success: true, deletedId: packageId };
  });
}

/**
 * Publishes draft content atomically to published columns with OCC and revision snapshotting.
 */
export function publishPricingPackage(
  packageId: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM pricing_packages WHERE id = ?').get(packageId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Pricing package not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Pricing package content has been modified by another administrator. Please reload before publishing.');
    }

    // Determine next version
    const maxVerRow = sqlite.prepare(
      "SELECT COALESCE(MAX(version_number), 0) as maxVer FROM content_revisions WHERE entity_type = 'pricing_package' AND entity_id = ?"
    ).get(packageId) as { maxVer: number };
    const nextVersion = maxVerRow.maxVer + 1;

    // Snapshot current published state
    const nowIso = new Date().toISOString();
    const snapshot = {
      _schemaVersion: 1,
      entityType: 'pricing_package',
      entityId: packageId,
      serviceId: current.service_id,
      packageName: current.published_package_name,
      priceDisplay: current.published_price_display,
      cadenceLabel: current.published_cadence_label,
      badgeLabel: current.published_badge_label,
      isPopular: current.published_is_popular,
      description: current.published_description,
      features: current.published_features,
      displayOrder: current.published_display_order,
      isVisible: current.published_is_visible,
      snapshottedAt: nowIso,
    };

    sqlite.prepare(`
      INSERT INTO content_revisions (entity_type, entity_id, version_number, data_snapshot, reason, changed_by)
      VALUES ('pricing_package', ?, ?, ?, 'MANUAL_PUBLISH', ?)
    `).run(packageId, nextVersion, JSON.stringify(snapshot), adminUserId);

    // Promote draft to published
    const newConcurrencyToken = crypto.randomUUID();
    sqlite.prepare(`
      UPDATE pricing_packages
      SET published_package_name = draft_package_name,
          published_price_display = draft_price_display,
          published_cadence_label = draft_cadence_label,
          published_badge_label = draft_badge_label,
          published_is_popular = draft_is_popular,
          published_description = draft_description,
          published_features = draft_features,
          published_display_order = draft_display_order,
          published_is_visible = draft_is_visible,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          last_published_at = ?
      WHERE id = ?
    `).run(newConcurrencyToken, nowIso, packageId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'PUBLISH', 'pricing_package', ?, ?, ?)
    `).run(adminUserId, String(packageId), `Published pricing package '${current.draft_package_name}' as Version ${nextVersion}`, ipAddress);

    return { success: true, versionNumber: nextVersion, newConcurrencyToken };
  });
}

/**
 * Discards unpublished draft changes, reverting draft columns to match published data.
 */
export function discardPricingPackageDraft(
  packageId: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const current = sqlite.prepare('SELECT * FROM pricing_packages WHERE id = ?').get(packageId) as any;
    if (!current) throw new Error('ENTITY_NOT_FOUND: Pricing package not found');

    if (current.concurrency_token !== expectedConcurrencyToken.trim()) {
      throw new Error('CONCURRENCY_CONFLICT: Content has been modified by another administrator.');
    }

    const newConcurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE pricing_packages
      SET draft_package_name = published_package_name,
          draft_price_display = published_price_display,
          draft_cadence_label = published_cadence_label,
          draft_badge_label = published_badge_label,
          draft_is_popular = published_is_popular,
          draft_description = published_description,
          draft_features = published_features,
          draft_display_order = published_display_order,
          draft_is_visible = published_is_visible,
          has_unpublished_changes = 0,
          concurrency_token = ?,
          draft_updated_at = ?
      WHERE id = ?
    `).run(newConcurrencyToken, now, packageId);

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DISCARD_DRAFT', 'pricing_package', ?, ?, ?)
    `).run(adminUserId, String(packageId), `Discarded drafts for package '${current.published_package_name}'`, ipAddress);

    return { success: true, newConcurrencyToken };
  });
}
