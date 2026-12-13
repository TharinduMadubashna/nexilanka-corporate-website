import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';

export const KNOWN_SETTING_KEYS = [
  'site_name',
  'site_tagline',
  'primary_email',
  'hotline_phone',
  'whatsapp_number',
  'whatsapp_default_message',
  'whatsapp_widget_active',
  'headquarters_address',
  'digitalhub_url',
] as const;

export type SiteSettingKey = (typeof KNOWN_SETTING_KEYS)[number];

export interface SiteSettingRecord {
  id: number;
  settingKey: string;
  publishedValue: string;
  draftValue: string;
  groupName: string;
  hasUnpublishedChanges: number;
  lastPublishedAt: string;
  draftUpdatedAt: string;
}

export interface CanonicalSiteSettingsSnapshot {
  _schemaVersion: number;
  entityType: 'site_settings';
  entityId: number;
  settings: Record<string, string>;
  snapshottedAt: string;
}

/**
 * Returns all site settings with both published and draft values for administrative management.
 */
export function getAllSettings(): SiteSettingRecord[] {
  const rows = sqlite.prepare(`
    SELECT 
      id,
      setting_key as settingKey,
      published_value as publishedValue,
      draft_value as draftValue,
      group_name as groupName,
      has_unpublished_changes as hasUnpublishedChanges,
      last_published_at as lastPublishedAt,
      draft_updated_at as draftUpdatedAt
    FROM site_settings
    ORDER BY id ASC
  `).all() as SiteSettingRecord[];

  return rows;
}

/**
 * Returns strictly published settings as a clean key-value mapping for public hydration and layouts.
 */
export function getPublishedSettings(): Record<string, string> {
  const rows = sqlite.prepare(`
    SELECT setting_key, published_value
    FROM site_settings
  `).all() as { setting_key: string; published_value: string }[];

  const settingsMap: Record<string, string> = {};
  for (const row of rows) {
    settingsMap[row.setting_key] = row.published_value;
  }
  return settingsMap;
}

/**
 * Updates draft values for specified setting keys.
 * Enforces validation against mock/placeholder WhatsApp activation.
 */
export function updateDraftSettings(
  updates: Record<string, string>,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const keys = Object.keys(updates);
    if (keys.length === 0) {
      throw new Error('NO_SETTINGS_PROVIDED: No settings fields submitted for update');
    }

    const currentRows = sqlite.prepare('SELECT * FROM site_settings').all() as any[];
    const currentMap = new Map<string, any>(currentRows.map((r) => [r.setting_key, r]));

    // Validate keys
    for (const key of keys) {
      if (!currentMap.has(key)) {
        throw new Error(`UNKNOWN_SETTING_KEY: Setting '${key}' is not a recognized configuration key`);
      }
    }

    // Executive Condition Enforcement:
    // Reject activating WhatsApp if number is empty or contains the demo placeholder (+94771234567)
    if (updates['whatsapp_widget_active'] === '1') {
      const targetNumber = (updates['whatsapp_number'] !== undefined
        ? updates['whatsapp_number']
        : currentMap.get('whatsapp_number')?.draft_value || '').trim();

      if (
        !targetNumber ||
        targetNumber === '+94771234567' ||
        targetNumber.includes('1234567') ||
        targetNumber.toLowerCase().includes('demo')
      ) {
        throw new Error(
          'WHATSAPP_ACTIVATION_REJECTED: The WhatsApp widget cannot be activated with a placeholder or empty phone number. An official corporate number must be provided.'
        );
      }
    }

    const now = new Date().toISOString();
    let updatedCount = 0;

    const updateStmt = sqlite.prepare(`
      UPDATE site_settings
      SET draft_value = ?,
          has_unpublished_changes = 1,
          draft_updated_at = ?
      WHERE setting_key = ?
    `);

    for (const key of keys) {
      const value = typeof updates[key] === 'string' ? updates[key].trim() : String(updates[key]);
      updateStmt.run(value, now, key);
      updatedCount++;
    }

    // Record administrative audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'UPDATE_DRAFT', 'site_settings', 'all', ?, ?)
    `).run(
      adminUserId,
      `Updated draft configuration for ${updatedCount} keys (${keys.join(', ')})`,
      ipAddress
    );

    return {
      success: true,
      updatedCount,
      settings: getAllSettings(),
    };
  });
}

/**
 * Publishes all draft settings atomically to published columns.
 * Generates an automated canonical snapshot in content_revisions.
 */
export function publishSettings(adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const currentRows = sqlite.prepare('SELECT * FROM site_settings').all() as any[];
    if (currentRows.length === 0) {
      throw new Error('NO_SETTINGS_FOUND: site_settings table is empty');
    }

    // 1. Determine next revision version number
    const maxVerRow = sqlite.prepare(
      "SELECT COALESCE(MAX(version_number), 0) as maxVer FROM content_revisions WHERE entity_type = 'site_settings' AND entity_id = 0"
    ).get() as { maxVer: number };
    const nextVersion = maxVerRow.maxVer + 1;

    // 2. Create canonical snapshot of current published state
    const currentPublishedMap: Record<string, string> = {};
    for (const r of currentRows) {
      currentPublishedMap[r.setting_key] = r.published_value;
    }

    const nowIso = new Date().toISOString();
    const snapshot: CanonicalSiteSettingsSnapshot = {
      _schemaVersion: 1,
      entityType: 'site_settings',
      entityId: 0,
      settings: currentPublishedMap,
      snapshottedAt: nowIso,
    };

    sqlite.prepare(`
      INSERT INTO content_revisions (entity_type, entity_id, version_number, data_snapshot, reason, changed_by)
      VALUES ('site_settings', 0, ?, ?, 'MANUAL_PUBLISH', ?)
    `).run(nextVersion, JSON.stringify(snapshot), adminUserId);

    // 3. Atomically copy draft_value into published_value and reset has_unpublished_changes
    sqlite.prepare(`
      UPDATE site_settings
      SET published_value = draft_value,
          has_unpublished_changes = 0,
          last_published_at = ?
    `).run(nowIso);

    // 4. Record audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'PUBLISH', 'site_settings', 'all', ?, ?)
    `).run(
      adminUserId,
      `Published all site settings to live portal (Snapshot Version ${nextVersion})`,
      ipAddress
    );

    return {
      success: true,
      publishedCount: currentRows.length,
      revisionVersion: nextVersion,
      settings: getAllSettings(),
    };
  });
}

/**
 * Discards all pending draft changes, restoring draft values from published values.
 */
export function discardDraftSettings(adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    sqlite.prepare(`
      UPDATE site_settings
      SET draft_value = published_value,
          has_unpublished_changes = 0,
          draft_updated_at = datetime('now')
      WHERE has_unpublished_changes = 1
    `).run();

    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
      VALUES (?, 'DISCARD_DRAFT', 'site_settings', 'all', ?, ?)
    `).run(adminUserId, 'Discarded uncommitted draft settings changes', ipAddress);

    return {
      success: true,
      settings: getAllSettings(),
    };
  });
}
