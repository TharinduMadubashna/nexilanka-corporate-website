import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Authoritative Constant: 14 Database Tables across Tier 1 (Content) and Tier 2 (Operational)
export const ALL_14_TABLES = [
  // Tier 1: Primary Content Entities
  'pages',
  'page_sections',
  'services',
  'pricing_packages',
  'portfolio_projects',
  'products',
  'articles',
  // Tier 2: System, Operational & Supporting Tables
  'site_settings',
  'contact_inquiries',
  'admin_users',
  'media_files',
  'media_usages',
  'content_revisions',
  'admin_audit_logs',
] as const;

export type TableName = (typeof ALL_14_TABLES)[number];

// ==========================================
// TIER 2: SYSTEM, AUTH & OPERATIONAL TABLES
// ==========================================

// 1. Admin Users & Governance
export const adminUsers = sqliteTable('admin_users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role', { enum: ['super_admin', 'editor'] }).notNull().default('editor'),
  isActive: integer('is_active').notNull().default(1),
  failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
  lockoutUntil: text('lockout_until'),
  lastLogin: text('last_login'),
  tokenVersion: integer('token_version').notNull().default(1),
  mustChangePassword: integer('must_change_password').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  usernameIdx: uniqueIndex('admin_users_username_idx').on(table.username),
  emailIdx: uniqueIndex('admin_users_email_idx').on(table.email),
}));

// 2. Global Site Configuration (Dual-State)
export const siteSettings = sqliteTable('site_settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  settingKey: text('setting_key').notNull().unique(),
  publishedValue: text('published_value').notNull(),
  draftValue: text('draft_value').notNull(),
  groupName: text('group_name').notNull().default('general'), // 'general', 'contact', 'whatsapp', 'seo'
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  keyIdx: uniqueIndex('site_settings_key_idx').on(table.settingKey),
}));

// ==========================================
// TIER 1: PRIMARY CONTENT ENTITIES (DUAL PAYLOAD)
// ==========================================

// 3. Website Pages (8 Routes)
export const pages = sqliteTable('pages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(), // '/', '/about', '/services', '/portfolio', '/products', '/insights', '/careers', '/contact'
  title: text('title').notNull(),
  publishedMetaTitle: text('published_meta_title').notNull(),
  publishedMetaDescription: text('published_meta_description').notNull(),
  draftMetaTitle: text('draft_meta_title').notNull(),
  draftMetaDescription: text('draft_meta_description').notNull(),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('published'),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  slugIdx: uniqueIndex('pages_slug_idx').on(table.slug),
}));

// 4. Flexible Page Sections (14 Sections across site)
export const pageSections = sqliteTable('page_sections', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  pageId: integer('page_id').notNull().references(() => pages.id, { onDelete: 'cascade' }),
  sectionKey: text('section_key').notNull(),
  sectionName: text('section_name').notNull(),

  // Published Payload (Public visitors query strictly these columns)
  publishedBadgeText: text('published_badge_text'),
  publishedHeading: text('published_heading').notNull(),
  publishedSubheading: text('published_subheading'),
  publishedContentBody: text('published_content_body'),
  publishedPrimaryCtaLabel: text('published_primary_cta_label'),
  publishedPrimaryCtaUrl: text('published_primary_cta_url'),
  publishedSecondaryCtaLabel: text('published_secondary_cta_label'),
  publishedSecondaryCtaUrl: text('published_secondary_cta_url'),
  publishedCustomStyles: text('published_custom_styles'),
  publishedDisplayOrder: integer('published_display_order').notNull().default(0),
  publishedIsVisible: integer('published_is_visible').notNull().default(1),

  // Draft Payload (Admin edits and signed preview query these columns)
  draftBadgeText: text('draft_badge_text'),
  draftHeading: text('draft_heading').notNull(),
  draftSubheading: text('draft_subheading'),
  draftContentBody: text('draft_content_body'),
  draftPrimaryCtaLabel: text('draft_primary_cta_label'),
  draftPrimaryCtaUrl: text('draft_primary_cta_url'),
  draftSecondaryCtaLabel: text('draft_secondary_cta_label'),
  draftSecondaryCtaUrl: text('draft_secondary_cta_url'),
  draftCustomStyles: text('draft_custom_styles'),
  draftDisplayOrder: integer('draft_display_order').notNull().default(0),
  draftIsVisible: integer('draft_is_visible').notNull().default(1),

  // Optimistic Concurrency Control (OCC) and Governance Metadata
  concurrencyToken: text('concurrency_token').notNull().default(''),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  lastPublishedBy: integer('last_published_by').references(() => adminUsers.id),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedBy: integer('draft_updated_by').references(() => adminUsers.id),
}, (table) => ({
  pageSectionIdx: index('page_sections_page_idx').on(table.pageId, table.sectionKey),
}));

// 5. Five Core Service Pillars (Dual-Payload)
export const services = sqliteTable('services', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  serviceCode: text('service_code').notNull().unique(),
  iconName: text('icon_name').notNull().default('Code2'),

  // Published Payload
  publishedTitle: text('published_title').notNull(),
  publishedShortTitle: text('published_short_title').notNull(),
  publishedTagline: text('published_tagline').notNull(),
  publishedDescription: text('published_description').notNull(),
  publishedSubServices: text('published_sub_services').notNull(), // JSON Array
  publishedFeatures: text('published_features').notNull(),       // JSON Array
  publishedDisplayOrder: integer('published_display_order').notNull().default(0),
  publishedIsVisible: integer('published_is_visible').notNull().default(1),

  // Draft Payload
  draftTitle: text('draft_title').notNull(),
  draftShortTitle: text('draft_short_title').notNull(),
  draftTagline: text('draft_tagline').notNull(),
  draftDescription: text('draft_description').notNull(),
  draftSubServices: text('draft_sub_services').notNull(),
  draftFeatures: text('draft_features').notNull(),
  draftDisplayOrder: integer('draft_display_order').notNull().default(0),
  draftIsVisible: integer('draft_is_visible').notNull().default(1),

  // Metadata
  concurrencyToken: text('concurrency_token').notNull().default(''),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
});

// 6. Pricing Packages (15 Packages across Services)
export const pricingPackages = sqliteTable('pricing_packages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  serviceId: integer('service_id').notNull().references(() => services.id, { onDelete: 'cascade' }),

  // Published Payload
  publishedPackageName: text('published_package_name').notNull(),
  publishedPriceDisplay: text('published_price_display').notNull(),
  publishedCadenceLabel: text('published_cadence_label').notNull().default('One-time illustrative demo pricing'),
  publishedBadgeLabel: text('published_badge_label'),
  publishedIsPopular: integer('published_is_popular').notNull().default(0),
  publishedDescription: text('published_description').notNull(),
  publishedFeatures: text('published_features').notNull(), // JSON Array
  publishedDisplayOrder: integer('published_display_order').notNull().default(0),
  publishedIsVisible: integer('published_is_visible').notNull().default(1),

  // Draft Payload
  draftPackageName: text('draft_package_name').notNull(),
  draftPriceDisplay: text('draft_price_display').notNull(),
  draftCadenceLabel: text('draft_cadence_label').notNull().default('One-time illustrative demo pricing'),
  draftBadgeLabel: text('draft_badge_label'),
  draftIsPopular: integer('draft_is_popular').notNull().default(0),
  draftDescription: text('draft_description').notNull(),
  draftFeatures: text('draft_features').notNull(),
  draftDisplayOrder: integer('draft_display_order').notNull().default(0),
  draftIsVisible: integer('draft_is_visible').notNull().default(1),

  // Metadata
  isDemoPricing: integer('is_demo_pricing').notNull().default(1),
  concurrencyToken: text('concurrency_token').notNull().default(''),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  servicePkgIdx: index('pricing_packages_service_idx').on(table.serviceId),
}));

// 7. Portfolio & Concept Projects (6 Case Studies)
export const portfolioProjects = sqliteTable('portfolio_projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectCode: text('project_code').notNull().unique(),
  category: text('category').notNull(),
  serviceCode: text('service_code').notNull(),
  accentColor: text('accent_color').notNull().default('#004B7A'),
  mockupPreset: text('mockup_preset').notNull().default('browser'),

  // Published Payload
  publishedTitle: text('published_title').notNull(),
  publishedTagline: text('published_tagline').notNull(),
  publishedDescription: text('published_description').notNull(),
  publishedBadgeLabel: text('published_badge_label').notNull().default('Concept Demo'),
  publishedTags: text('published_tags').notNull(),                 // JSON Array
  publishedDeliverables: text('published_deliverables').notNull(), // JSON Array
  publishedStats: text('published_stats').notNull(),               // JSON Array
  publishedDisplayOrder: integer('published_display_order').notNull().default(0),
  publishedIsVisible: integer('published_is_visible').notNull().default(1),

  // Draft Payload
  draftTitle: text('draft_title').notNull(),
  draftTagline: text('draft_tagline').notNull(),
  draftDescription: text('draft_description').notNull(),
  draftBadgeLabel: text('draft_badge_label').notNull().default('Concept Demo'),
  draftTags: text('draft_tags').notNull(),
  draftDeliverables: text('draft_deliverables').notNull(),
  draftStats: text('draft_stats').notNull(),
  draftDisplayOrder: integer('draft_display_order').notNull().default(0),
  draftIsVisible: integer('draft_is_visible').notNull().default(1),

  // Metadata
  concurrencyToken: text('concurrency_token').notNull().default(''),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
});

// 8. Products & Digital Ecosystem (4 Software Products)
export const products = sqliteTable('products', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  productCode: text('product_code').notNull().unique(),
  category: text('category').notNull(),
  externalStoreUrl: text('external_store_url').notNull().default('https://digitalhub.lk'),
  isSubsidiaryFlagship: integer('is_subsidiary_flagship').notNull().default(0),

  // Published Payload
  publishedTitle: text('published_title').notNull(),
  publishedTagline: text('published_tagline').notNull(),
  publishedDescription: text('published_description').notNull(),
  publishedPricingNote: text('published_pricing_note'),
  publishedDisplayOrder: integer('published_display_order').notNull().default(0),
  publishedIsVisible: integer('published_is_visible').notNull().default(1),

  // Draft Payload
  draftTitle: text('draft_title').notNull(),
  draftTagline: text('draft_tagline').notNull(),
  draftDescription: text('draft_description').notNull(),
  draftPricingNote: text('draft_pricing_note'),
  draftDisplayOrder: integer('draft_display_order').notNull().default(0),
  draftIsVisible: integer('draft_is_visible').notNull().default(1),

  // Metadata
  concurrencyToken: text('concurrency_token').notNull().default(''),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at').notNull().default(sql`(datetime('now'))`),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
});

// 9. Media Library Files
export const mediaFiles = sqliteTable('media_files', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fileName: text('file_name').notNull().unique(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),          // 'image/jpeg', 'image/png', 'image/webp' only
  fileSize: integer('file_size').notNull(),       // bytes
  filePath: text('file_path').notNull(),          // /uploads/[UUID].[ext]
  width: integer('width'),
  height: integer('height'),
  altText: text('alt_text'),
  uploadedBy: integer('uploaded_by').references(() => adminUsers.id),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// 10. Explicit Media Usages & Relationship Tracking
export const mediaUsages = sqliteTable('media_usages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  mediaId: integer('media_id').notNull().references(() => mediaFiles.id, { onDelete: 'restrict' }),
  entityType: text('entity_type').notNull(),
  entityId: integer('entity_id').notNull(),
  fieldName: text('field_name').notNull(),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  mediaUsageIdx: index('media_usages_media_idx').on(table.mediaId),
  entityUsageIdx: index('media_usages_entity_idx').on(table.entityType, table.entityId),
}));

// 11. Insights & Blog Articles (3 Articles)
export const articles = sqliteTable('articles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  readTime: text('read_time').notNull().default('5 min read'),
  authorName: text('author_name').notNull().default('Nexilanka Engineering Desk'),

  // Published Payload
  publishedTitle: text('published_title').notNull(),
  publishedExcerpt: text('published_excerpt').notNull(),
  publishedContentMarkdown: text('published_content_markdown').notNull(),
  publishedTags: text('published_tags').notNull().default('[]'),
  publishedFeaturedImage: text('published_featured_image').default(''),
  publishedMetaTitle: text('published_meta_title').default(''),
  publishedMetaDescription: text('published_meta_description').default(''),
  publishedAt: text('published_at'),
  publishedIsVisible: integer('published_is_visible').notNull().default(1),

  // Draft Payload
  draftTitle: text('draft_title').notNull(),
  draftExcerpt: text('draft_excerpt').notNull(),
  draftContentMarkdown: text('draft_content_markdown').notNull(),
  draftTags: text('draft_tags').notNull().default('[]'),
  draftFeaturedImage: text('draft_featured_image').default(''),
  draftMetaTitle: text('draft_meta_title').default(''),
  draftMetaDescription: text('draft_meta_description').default(''),
  draftIsVisible: integer('draft_is_visible').notNull().default(1),

  // Metadata
  concurrencyToken: text('concurrency_token').notNull().default(''),
  hasUnpublishedChanges: integer('has_unpublished_changes').notNull().default(0),
  lastPublishedAt: text('last_published_at'),
  draftUpdatedAt: text('draft_updated_at').notNull().default(sql`(datetime('now'))`),
});

// 12. Contact Inquiries & RFP Submissions
export const contactInquiries = sqliteTable('contact_inquiries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  company: text('company').notNull(),
  serviceInterest: text('service_interest').notNull(),
  budgetTier: text('budget_tier'),
  message: text('message').notNull(),
  status: text('status', { enum: ['new', 'in_review', 'responded', 'archived'] }).notNull().default('new'),
  internalNotes: text('internal_notes'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// 13. Content Revisions & Rollback Snapshots
export const contentRevisions = sqliteTable('content_revisions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  entityType: text('entity_type').notNull(),
  entityId: integer('entity_id').notNull(),
  versionNumber: integer('version_number').notNull(),
  dataSnapshot: text('data_snapshot').notNull(), // Canonical JSON snapshot of published payload
  reason: text('reason').notNull().default('MANUAL_PUBLISH'), // 'MANUAL_PUBLISH', 'PRE_ROLLBACK_BACKUP'
  changedBy: integer('changed_by').references(() => adminUsers.id),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  revIdx: index('content_revisions_entity_idx').on(table.entityType, table.entityId),
  entityVersionIdx: uniqueIndex('content_revisions_entity_ver_idx').on(table.entityType, table.entityId, table.versionNumber),
}));

// 14. Admin Security & Audit Trail
export const adminAuditLogs = sqliteTable('admin_audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => adminUsers.id),
  actionType: text('action_type').notNull(), // 'LOGIN', 'LOGOUT', 'UPDATE_DRAFT', 'DISCARD_DRAFT', 'PUBLISH', 'ROLLBACK', 'BACKUP_CREATE', 'BACKUP_RESTORE', 'CACHE_PURGE'
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  details: text('details'),
  ipAddress: text('ip_address'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});
