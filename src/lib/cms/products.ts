import { sqlite } from '../db/client';
import { runImmediateTransaction } from '../db/transactions';
import crypto from 'crypto';

export interface ProductDraftPayload {
  category?: string;
  externalStoreUrl?: string;
  isSubsidiaryFlagship?: number;
  title: string;
  tagline: string;
  description: string;
  pricingNote?: string | null;
  displayOrder?: number;
  isVisible?: number;
}

export interface ProductCreatePayload extends ProductDraftPayload {
  productCode: string;
}

/**
 * Returns all products for admin management.
 */
export function getAllProductsAdmin() {
  return sqlite.prepare(`
    SELECT * FROM products
    ORDER BY draft_display_order ASC, id ASC
  `).all() as any[];
}

/**
 * Returns a single product by ID.
 */
export function getProductByIdAdmin(id: number) {
  return sqlite.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;
}

/**
 * Creates a new product.
 */
export function createProduct(payload: ProductCreatePayload, adminUserId: number, ipAddress: string) {
  return runImmediateTransaction(() => {
    const productCode = payload.productCode.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!productCode) throw new Error('INVALID_PRODUCT_CODE: Product code cannot be empty');

    const existing = sqlite.prepare('SELECT id FROM products WHERE product_code = ?').get(productCode);
    if (existing) throw new Error(`DUPLICATE_PRODUCT_CODE: Product code '${productCode}' already exists`);

    const category = payload.category?.trim() || 'Software Licensing Platform';
    const externalStoreUrl = payload.externalStoreUrl?.trim() || 'https://digitalhub.lk';
    const isSubsidiaryFlagship = payload.isSubsidiaryFlagship ?? 0;
    const pricingNote = payload.pricingNote !== undefined ? payload.pricingNote?.trim() || null : null;
    const displayOrder = payload.displayOrder ?? 0;
    const isVisible = payload.isVisible ?? 1;

    const concurrencyToken = crypto.randomUUID();
    const now = new Date().toISOString();

    const info = sqlite.prepare(`
      INSERT INTO products (
        product_code, category, external_store_url, is_subsidiary_flagship,
        published_title, published_tagline, published_description, published_pricing_note,
        published_display_order, published_is_visible,
        draft_title, draft_tagline, draft_description, draft_pricing_note,
        draft_display_order, draft_is_visible,
        concurrency_token, has_unpublished_changes, last_published_at, draft_updated_at
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, 0, ?, ?
      )
    `).run(
      productCode,
      category,
      externalStoreUrl,
      isSubsidiaryFlagship,
      payload.title.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      pricingNote,
      displayOrder,
      isVisible,
      payload.title.trim(),
      payload.tagline.trim(),
      payload.description.trim(),
      pricingNote,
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
      VALUES (?, 'create', 'product', ?, ?, ?, ?)
    `).run(
      adminUserId,
      newId,
      JSON.stringify({ productCode, title: payload.title }),
      ipAddress,
      now
    );

    return getProductByIdAdmin(newId);
  });
}

/**
 * Updates draft content of a product with OCC validation.
 */
export function updateProductDraft(
  id: number,
  payload: Partial<ProductDraftPayload>,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Product not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Product was modified by another session. Please reload.');
    }

    const title = payload.title !== undefined ? payload.title.trim() : existing.draft_title;
    const tagline = payload.tagline !== undefined ? payload.tagline.trim() : existing.draft_tagline;
    const description = payload.description !== undefined ? payload.description.trim() : existing.draft_description;
    const category = payload.category !== undefined ? payload.category.trim() : existing.category;
    const externalStoreUrl = payload.externalStoreUrl !== undefined ? payload.externalStoreUrl.trim() : existing.external_store_url;
    const isSubsidiaryFlagship = payload.isSubsidiaryFlagship !== undefined ? payload.isSubsidiaryFlagship : existing.is_subsidiary_flagship;
    const pricingNote = payload.pricingNote !== undefined ? (payload.pricingNote ? payload.pricingNote.trim() : null) : existing.draft_pricing_note;
    const displayOrder = payload.displayOrder !== undefined ? payload.displayOrder : existing.draft_display_order;
    const isVisible = payload.isVisible !== undefined ? payload.isVisible : existing.draft_is_visible;

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE products SET
        category = ?,
        external_store_url = ?,
        is_subsidiary_flagship = ?,
        draft_title = ?,
        draft_tagline = ?,
        draft_description = ?,
        draft_pricing_note = ?,
        draft_display_order = ?,
        draft_is_visible = ?,
        concurrency_token = ?,
        has_unpublished_changes = 1,
        draft_updated_at = ?
      WHERE id = ?
    `).run(
      category,
      externalStoreUrl,
      isSubsidiaryFlagship,
      title,
      tagline,
      description,
      pricingNote,
      displayOrder,
      isVisible,
      nextToken,
      now,
      id
    );

    // Audit log
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'update_draft', 'product', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ changes: Object.keys(payload) }),
      ipAddress,
      now
    );

    return getProductByIdAdmin(id);
  });
}

/**
 * Publishes draft changes to the live site.
 */
export function publishProduct(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Product not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Product was modified by another session. Please reload.');
    }

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE products SET
        published_title = draft_title,
        published_tagline = draft_tagline,
        published_description = draft_description,
        published_pricing_note = draft_pricing_note,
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
      VALUES (?, 'publish', 'product', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ publishedTitle: existing.draft_title }),
      ipAddress,
      now
    );

    return getProductByIdAdmin(id);
  });
}

/**
 * Discards draft changes, resetting draft columns to published values.
 */
export function discardProductDraft(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Product not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Product was modified by another session. Please reload.');
    }

    const nextToken = crypto.randomUUID();
    const now = new Date().toISOString();

    sqlite.prepare(`
      UPDATE products SET
        draft_title = published_title,
        draft_tagline = published_tagline,
        draft_description = published_description,
        draft_pricing_note = published_pricing_note,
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
      VALUES (?, 'discard_draft', 'product', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ action: 'discard_draft' }),
      ipAddress,
      now
    );

    return getProductByIdAdmin(id);
  });
}

/**
 * Deletes a product.
 */
export function deleteProduct(
  id: number,
  expectedConcurrencyToken: string,
  adminUserId: number,
  ipAddress: string
) {
  return runImmediateTransaction(() => {
    const existing = sqlite.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;
    if (!existing) throw new Error('NOT_FOUND: Product not found');

    if (existing.concurrency_token && existing.concurrency_token !== expectedConcurrencyToken) {
      throw new Error('CONCURRENCY_CONFLICT: Product was modified by another session. Please reload.');
    }

    sqlite.prepare('DELETE FROM products WHERE id = ?').run(id);

    const now = new Date().toISOString();
    sqlite.prepare(`
      INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
      VALUES (?, 'delete', 'product', ?, ?, ?, ?)
    `).run(
      adminUserId,
      id,
      JSON.stringify({ productCode: existing.product_code, title: existing.published_title }),
      ipAddress,
      now
    );

    return { success: true, deletedId: id };
  });
}
