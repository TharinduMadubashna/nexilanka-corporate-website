import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import { ValidatedImage } from '../media/validator';
import fs from 'fs';
import path from 'path';

export interface MediaItem {
  id: number;
  file_name: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  file_path: string;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  uploaded_by: number | null;
  created_at: string;
  usage_count: number;
}

export interface MediaUsageItem {
  id: number;
  media_id: number;
  entity_type: string;
  entity_id: number;
  field_name: string;
  created_at: string;
}

/**
 * Returns all media files with usage counts, search, filtering, and pagination.
 */
export function getAllMediaAdmin(options: {
  search?: string;
  mimeType?: string;
  page?: number;
  limit?: number;
} = {}) {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 24));
  const offset = (page - 1) * limit;

  let whereClauses: string[] = [];
  let params: any[] = [];

  if (options.search && options.search.trim()) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    whereClauses.push('(LOWER(m.file_name) LIKE ? OR LOWER(m.original_name) LIKE ? OR LOWER(m.alt_text) LIKE ?)');
    params.push(q, q, q);
  }

  if (options.mimeType && options.mimeType !== 'all') {
    if (options.mimeType.includes('/')) {
      whereClauses.push('m.mime_type = ?');
      params.push(options.mimeType);
    } else {
      whereClauses.push('m.mime_type LIKE ?');
      params.push(`%${options.mimeType}%`);
    }
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const totalRow = sqlite.prepare(`
    SELECT COUNT(*) as total
    FROM media_files m
    ${whereSql}
  `).get(...params) as any;

  const total = totalRow?.total || 0;

  const items = sqlite.prepare(`
    SELECT 
      m.id, m.file_name, m.original_name, m.mime_type, m.file_size, m.file_path,
      m.width, m.height, m.alt_text, m.uploaded_by, m.created_at,
      COUNT(u.id) as usage_count
    FROM media_files m
    LEFT JOIN media_usages u ON m.id = u.media_id
    ${whereSql}
    GROUP BY m.id
    ORDER BY m.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset) as MediaItem[];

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
 * Retrieves a single media file by ID with all its usage references.
 */
export function getMediaByIdAdmin(id: number) {
  const media = sqlite.prepare(`
    SELECT 
      m.id, m.file_name, m.original_name, m.mime_type, m.file_size, m.file_path,
      m.width, m.height, m.alt_text, m.uploaded_by, m.created_at,
      COUNT(u.id) as usage_count
    FROM media_files m
    LEFT JOIN media_usages u ON m.id = u.media_id
    WHERE m.id = ?
    GROUP BY m.id
  `).get(id) as MediaItem | undefined;

  if (!media) return null;

  const usages = sqlite.prepare(`
    SELECT id, media_id, entity_type, entity_id, field_name, created_at
    FROM media_usages
    WHERE media_id = ?
    ORDER BY id DESC
  `).all(id) as MediaUsageItem[];

  return {
    ...media,
    usages,
  };
}

/**
 * Records a newly uploaded media file into the database.
 */
export function createMediaRecord(
  data: ValidatedImage,
  altText: string,
  uploadedBy: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const now = new Date().toISOString();

    const info = sqlite.prepare(`
      INSERT INTO media_files (
        file_name, original_name, mime_type, file_size, file_path,
        width, height, alt_text, uploaded_by, created_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?
      )
    `).run(
      data.fileName,
      data.originalName,
      data.mimeType,
      data.fileSize,
      data.filePath,
      data.width,
      data.height,
      altText || data.originalName,
      uploadedBy,
      now
    );

    const insertedId = info.lastInsertRowid as number;

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'upload_media', 'media_file', ?, ?, ?, ?)
    `).run(
      uploadedBy,
      insertedId,
      JSON.stringify({ fileName: data.fileName, originalName: data.originalName, size: data.fileSize }),
      ipAddress,
      now
    );

    return getMediaByIdAdmin(insertedId);
  });
}

/**
 * Updates metadata (alt text) for an existing media file.
 */
export function updateMediaMetadata(
  id: number,
  altText: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT id, file_name FROM media_files WHERE id = ?').get(id) as any;
    if (!existing) {
      throw new Error('NOT_FOUND: Media file not found.');
    }

    sqlite.prepare('UPDATE media_files SET alt_text = ? WHERE id = ?').run(altText.trim(), id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'update_media_metadata', 'media_file', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ altText: altText.trim() }),
      ipAddress,
      now
    );

    return getMediaByIdAdmin(id);
  });
}

/**
 * Deletes a media file safely. Rejects deletion if referenced by any content.
 */
export function deleteMediaFile(id: number, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT id, file_name, file_path FROM media_files WHERE id = ?').get(id) as any;
    if (!existing) {
      throw new Error('NOT_FOUND: Media file not found.');
    }

    // 1. Check media_usages table
    const usagesCount = (
      sqlite.prepare('SELECT COUNT(*) as count FROM media_usages WHERE media_id = ?').get(id) as any
    )?.count || 0;

    if (usagesCount > 0) {
      throw new Error(
        `MEDIA_IN_USE: Cannot delete media file '${existing.file_name}' because it is currently referenced by ${usagesCount} content element(s). Please remove all references first.`
      );
    }

    // 2. Physical file deletion from disk
    const diskPath = path.join(process.cwd(), 'public', 'uploads', existing.file_name);
    try {
      if (fs.existsSync(diskPath)) {
        fs.unlinkSync(diskPath);
      }
    } catch (err: any) {
      console.warn(`Warning: Could not remove file on disk: ${diskPath}`, err);
    }

    // 3. Database deletion
    sqlite.prepare('DELETE FROM media_files WHERE id = ?').run(id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'delete_media', 'media_file', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ fileName: existing.file_name }),
      ipAddress,
      now
    );

    return { success: true, deletedId: id };
  });
}

/**
 * Records or updates a media usage link.
 */
export function recordMediaUsage(
  mediaId: number,
  entityType: string,
  entityId: number,
  fieldName: string
) {
  return runImmediateTransaction(() => {
    // Check if usage already exists
    const existing = sqlite.prepare(`
      SELECT id FROM media_usages
      WHERE media_id = ? AND entity_type = ? AND entity_id = ? AND field_name = ?
    `).get(mediaId, entityType, entityId, fieldName);

    if (!existing) {
      sqlite.prepare(`
        INSERT INTO media_usages (media_id, entity_type, entity_id, field_name, created_at)
        VALUES (?, ?, ?, ?, datetime('now'))
      `).run(mediaId, entityType, entityId, fieldName);
    }
  });
}

/**
 * Removes media usages for an entity when an image reference is cleared or changed.
 */
export function removeMediaUsage(entityType: string, entityId: number, fieldName?: string) {
  return runImmediateTransaction(() => {
    if (fieldName) {
      sqlite.prepare(`
        DELETE FROM media_usages
        WHERE entity_type = ? AND entity_id = ? AND field_name = ?
      `).run(entityType, entityId, fieldName);
    } else {
      sqlite.prepare(`
        DELETE FROM media_usages
        WHERE entity_type = ? AND entity_id = ?
      `).run(entityType, entityId);
    }
  });
}
