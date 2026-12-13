import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import crypto from 'crypto';

export interface ArticleDraftPayload {
  category?: string;
  readTime?: string;
  authorName?: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  tags?: string[] | string;
  featuredImage?: string;
  metaTitle?: string;
  metaDescription?: string;
  isVisible?: number;
}

export interface ArticleCreatePayload extends ArticleDraftPayload {
  slug: string;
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

function parseJsonArray(val: string | null | undefined): string[] {
  if (!val) return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Returns all articles for admin management.
 */
export function getAllArticlesAdmin() {
  const rows = sqlite.prepare(`
    SELECT * FROM articles
    ORDER BY id DESC
  `).all() as any[];

  return rows.map((r) => ({
    ...r,
    published_tags: parseJsonArray(r.published_tags),
    draft_tags: parseJsonArray(r.draft_tags),
  }));
}

/**
 * Returns a single article by ID for admin.
 */
export function getArticleByIdAdmin(id: number) {
  const row = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as any;
  if (!row) return null;

  return {
    ...row,
    published_tags: parseJsonArray(row.published_tags),
    draft_tags: parseJsonArray(row.draft_tags),
  };
}

/**
 * Returns a single article by slug for admin.
 */
export function getArticleBySlugAdmin(slug: string) {
  const row = sqlite.prepare('SELECT * FROM articles WHERE slug = ?').get(slug) as any;
  if (!row) return null;

  return {
    ...row,
    published_tags: parseJsonArray(row.published_tags),
    draft_tags: parseJsonArray(row.draft_tags),
  };
}

/**
 * Creates a new article in the database.
 */
export function createArticle(payload: ArticleCreatePayload, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const slug = payload.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (!slug) throw new Error('INVALID_SLUG: Article slug cannot be empty');

    const existing = sqlite.prepare('SELECT id FROM articles WHERE slug = ?').get(slug);
    if (existing) throw new Error(`DUPLICATE_SLUG: Article slug '${slug}' already exists`);

    const category = payload.category?.trim() || 'Engineering';
    const readTime = payload.readTime?.trim() || '5 min read';
    const authorName = payload.authorName?.trim() || 'Nexilanka Engineering Desk';
    const tagsJson = normalizeJsonArray(payload.tags);
    const featuredImage = payload.featuredImage?.trim() || '';
    const metaTitle = payload.metaTitle?.trim() || `${payload.title.trim()} | Nexilanka Insights`;
    const metaDescription = payload.metaDescription?.trim() || payload.excerpt.trim();

    const title = payload.title.trim();
    const excerpt = payload.excerpt.trim();
    const contentMarkdown = payload.contentMarkdown?.trim() || `# ${title}\n\n${excerpt}`;
    const isVisible = payload.isVisible ?? 1;

    const concurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    const info = sqlite.prepare(`
      INSERT INTO articles (
        slug, category, read_time, author_name,
        published_title, published_excerpt, published_content_markdown,
        published_tags, published_featured_image, published_meta_title, published_meta_description,
        published_at, published_is_visible,
        draft_title, draft_excerpt, draft_content_markdown,
        draft_tags, draft_featured_image, draft_meta_title, draft_meta_description,
        draft_is_visible,
        concurrency_token, has_unpublished_changes, last_published_at, draft_updated_at
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?,
        ?, 0, ?, ?
      )
    `).run(
      slug,
      category,
      readTime,
      authorName,
      title,
      excerpt,
      contentMarkdown,
      tagsJson,
      featuredImage,
      metaTitle,
      metaDescription,
      now,
      isVisible,
      title,
      excerpt,
      contentMarkdown,
      tagsJson,
      featuredImage,
      metaTitle,
      metaDescription,
      isVisible,
      concurrencyToken,
      now,
      now
    );

    const insertedId = info.lastInsertRowid as number;

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'create', 'article', ?, ?, ?, ?)
    `).run(
      adminUserId,
      insertedId,
      JSON.stringify({ slug, title, category }),
      ipAddress,
      now
    );

    return getArticleByIdAdmin(insertedId);
  });
}

/**
 * Updates an article draft payload with optimistic concurrency control (OCC).
 */
export function updateArticleDraft(
  id: number,
  payload: ArticleDraftPayload,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Article not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Article was modified by another session. Please reload.');
    }

    const title = payload.title !== undefined ? payload.title.trim() : existing.draft_title;
    const excerpt = payload.excerpt !== undefined ? payload.excerpt.trim() : existing.draft_excerpt;
    const contentMarkdown = payload.contentMarkdown !== undefined ? payload.contentMarkdown.trim() : existing.draft_content_markdown;
    const category = payload.category !== undefined ? payload.category.trim() : existing.category;
    const readTime = payload.readTime !== undefined ? payload.readTime.trim() : existing.read_time;
    const authorName = payload.authorName !== undefined ? payload.authorName.trim() : existing.author_name;
    const tagsJson = payload.tags !== undefined ? normalizeJsonArray(payload.tags) : existing.draft_tags;
    const featuredImage = payload.featuredImage !== undefined ? payload.featuredImage.trim() : existing.draft_featured_image;
    const metaTitle = payload.metaTitle !== undefined ? payload.metaTitle.trim() : existing.draft_meta_title;
    const metaDescription = payload.metaDescription !== undefined ? payload.metaDescription.trim() : existing.draft_meta_description;
    const isVisible = payload.isVisible !== undefined ? payload.isVisible : existing.draft_is_visible;

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE articles SET
        category = ?,
        read_time = ?,
        author_name = ?,
        draft_title = ?,
        draft_excerpt = ?,
        draft_content_markdown = ?,
        draft_tags = ?,
        draft_featured_image = ?,
        draft_meta_title = ?,
        draft_meta_description = ?,
        draft_is_visible = ?,
        concurrency_token = ?,
        has_unpublished_changes = 1,
        draft_updated_at = ?
      WHERE id = ?
    `).run(
      category,
      readTime,
      authorName,
      title,
      excerpt,
      contentMarkdown,
      tagsJson,
      featuredImage,
      metaTitle,
      metaDescription,
      isVisible,
      nextToken,
      now,
      id
    );

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'update_draft', 'article', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ changes: Object.keys(payload) }),
      ipAddress,
      now
    );

    return getArticleByIdAdmin(id);
  });
}

/**
 * Publishes draft changes to the live site.
 */
export function publishArticle(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Article not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Article was modified by another session. Please reload.');
    }

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE articles SET
        published_title = draft_title,
        published_excerpt = draft_excerpt,
        published_content_markdown = draft_content_markdown,
        published_tags = draft_tags,
        published_featured_image = draft_featured_image,
        published_meta_title = draft_meta_title,
        published_meta_description = draft_meta_description,
        published_is_visible = draft_is_visible,
        published_at = CASE WHEN published_at IS NULL THEN ? ELSE published_at END,
        has_unpublished_changes = 0,
        concurrency_token = ?,
        last_published_at = ?
      WHERE id = ?
    `).run(now, nextToken, now, id);

    // Record revision in content_revisions
    const publishedRecord = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as any;
    const versionRow = sqlite.prepare(`
      SELECT MAX(version_number) as max_ver FROM content_revisions 
      WHERE entity_type = 'article' AND entity_id = ?
    `).get(id) as any;
    const nextVersion = (versionRow?.max_ver || 0) + 1;

    sqlite.prepare(`
      INSERT INTO content_revisions (entity_type, entity_id, version_number, data_snapshot, reason, changed_by, created_at)
      VALUES ('article', ?, ?, ?, 'MANUAL_PUBLISH', ?, ?)
    `).run(
      id,
      nextVersion,
      JSON.stringify(publishedRecord),
      adminUserId,
      now
    );

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'publish', 'article', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ publishedTitle: existing.draft_title, version: nextVersion }),
      ipAddress,
      now
    );

    return getArticleByIdAdmin(id);
  });
}

/**
 * Discards draft changes, resetting draft columns to published values.
 */
export function discardArticleDraft(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Article not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Article was modified by another session. Please reload.');
    }

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE articles SET
        draft_title = published_title,
        draft_excerpt = published_excerpt,
        draft_content_markdown = published_content_markdown,
        draft_tags = published_tags,
        draft_featured_image = published_featured_image,
        draft_meta_title = published_meta_title,
        draft_meta_description = published_meta_description,
        draft_is_visible = published_is_visible,
        has_unpublished_changes = 0,
        concurrency_token = ?,
        draft_updated_at = ?
      WHERE id = ?
    `).run(nextToken, now, id);

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'discard_draft', 'article', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ action: 'discard_draft' }),
      ipAddress,
      now
    );

    return getArticleByIdAdmin(id);
  });
}

/**
 * Deletes an article from the database.
 */
export function deleteArticle(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Article not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Article was modified by another session. Please reload.');
    }

    sqlite.prepare('DELETE FROM articles WHERE id = ?').run(id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'delete', 'article', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ slug: existing.slug, title: existing.published_title }),
      ipAddress,
      now
    );

    return { success: true, deletedId: id };
  });
}
