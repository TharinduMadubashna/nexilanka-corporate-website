CREATE TABLE `admin_audit_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`action_type` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text,
	`details` text,
	`ip_address` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `admin_users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`full_name` text NOT NULL,
	`role` text DEFAULT 'editor' NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`failed_login_attempts` integer DEFAULT 0 NOT NULL,
	`lockout_until` text,
	`last_login` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_username_unique` ON `admin_users` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_unique` ON `admin_users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_username_idx` ON `admin_users` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_idx` ON `admin_users` (`email`);--> statement-breakpoint
CREATE TABLE `articles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`category` text NOT NULL,
	`read_time` text DEFAULT '5 min read' NOT NULL,
	`author_name` text DEFAULT 'Nexilanka Engineering Desk' NOT NULL,
	`published_title` text NOT NULL,
	`published_excerpt` text NOT NULL,
	`published_content_markdown` text NOT NULL,
	`published_at` text,
	`published_is_visible` integer DEFAULT 1 NOT NULL,
	`draft_title` text NOT NULL,
	`draft_excerpt` text NOT NULL,
	`draft_content_markdown` text NOT NULL,
	`draft_is_visible` integer DEFAULT 1 NOT NULL,
	`concurrency_token` text DEFAULT '' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `articles_slug_unique` ON `articles` (`slug`);--> statement-breakpoint
CREATE TABLE `contact_inquiries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`full_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`company` text NOT NULL,
	`service_interest` text NOT NULL,
	`budget_tier` text,
	`message` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`internal_notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `content_revisions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` integer NOT NULL,
	`version_number` integer NOT NULL,
	`data_snapshot` text NOT NULL,
	`reason` text DEFAULT 'MANUAL_PUBLISH' NOT NULL,
	`changed_by` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`changed_by`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `content_revisions_entity_idx` ON `content_revisions` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `content_revisions_entity_ver_idx` ON `content_revisions` (`entity_type`,`entity_id`,`version_number`);--> statement-breakpoint
CREATE TABLE `media_files` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`file_name` text NOT NULL,
	`original_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`file_size` integer NOT NULL,
	`file_path` text NOT NULL,
	`width` integer,
	`height` integer,
	`alt_text` text,
	`uploaded_by` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`uploaded_by`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_files_file_name_unique` ON `media_files` (`file_name`);--> statement-breakpoint
CREATE TABLE `media_usages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`media_id` integer NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` integer NOT NULL,
	`field_name` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`media_id`) REFERENCES `media_files`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `media_usages_media_idx` ON `media_usages` (`media_id`);--> statement-breakpoint
CREATE INDEX `media_usages_entity_idx` ON `media_usages` (`entity_type`,`entity_id`);--> statement-breakpoint
CREATE TABLE `page_sections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`page_id` integer NOT NULL,
	`section_key` text NOT NULL,
	`section_name` text NOT NULL,
	`published_badge_text` text,
	`published_heading` text NOT NULL,
	`published_subheading` text,
	`published_content_body` text,
	`published_primary_cta_label` text,
	`published_primary_cta_url` text,
	`published_secondary_cta_label` text,
	`published_secondary_cta_url` text,
	`published_custom_styles` text,
	`published_display_order` integer DEFAULT 0 NOT NULL,
	`published_is_visible` integer DEFAULT 1 NOT NULL,
	`draft_badge_text` text,
	`draft_heading` text NOT NULL,
	`draft_subheading` text,
	`draft_content_body` text,
	`draft_primary_cta_label` text,
	`draft_primary_cta_url` text,
	`draft_secondary_cta_label` text,
	`draft_secondary_cta_url` text,
	`draft_custom_styles` text,
	`draft_display_order` integer DEFAULT 0 NOT NULL,
	`draft_is_visible` integer DEFAULT 1 NOT NULL,
	`concurrency_token` text DEFAULT '' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`last_published_by` integer,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_by` integer,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`last_published_by`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`draft_updated_by`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `page_sections_page_idx` ON `page_sections` (`page_id`,`section_key`);--> statement-breakpoint
CREATE TABLE `pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`published_meta_title` text NOT NULL,
	`published_meta_description` text NOT NULL,
	`draft_meta_title` text NOT NULL,
	`draft_meta_description` text NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'published' NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pages_slug_unique` ON `pages` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `pages_slug_idx` ON `pages` (`slug`);--> statement-breakpoint
CREATE TABLE `portfolio_projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_code` text NOT NULL,
	`category` text NOT NULL,
	`service_code` text NOT NULL,
	`accent_color` text DEFAULT '#004B7A' NOT NULL,
	`mockup_preset` text DEFAULT 'browser' NOT NULL,
	`published_title` text NOT NULL,
	`published_tagline` text NOT NULL,
	`published_description` text NOT NULL,
	`published_badge_label` text DEFAULT 'Concept Demo' NOT NULL,
	`published_tags` text NOT NULL,
	`published_deliverables` text NOT NULL,
	`published_stats` text NOT NULL,
	`published_display_order` integer DEFAULT 0 NOT NULL,
	`published_is_visible` integer DEFAULT 1 NOT NULL,
	`draft_title` text NOT NULL,
	`draft_tagline` text NOT NULL,
	`draft_description` text NOT NULL,
	`draft_badge_label` text DEFAULT 'Concept Demo' NOT NULL,
	`draft_tags` text NOT NULL,
	`draft_deliverables` text NOT NULL,
	`draft_stats` text NOT NULL,
	`draft_display_order` integer DEFAULT 0 NOT NULL,
	`draft_is_visible` integer DEFAULT 1 NOT NULL,
	`concurrency_token` text DEFAULT '' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_projects_project_code_unique` ON `portfolio_projects` (`project_code`);--> statement-breakpoint
CREATE TABLE `pricing_packages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`service_id` integer NOT NULL,
	`published_package_name` text NOT NULL,
	`published_price_display` text NOT NULL,
	`published_cadence_label` text DEFAULT 'One-time illustrative demo pricing' NOT NULL,
	`published_badge_label` text,
	`published_is_popular` integer DEFAULT 0 NOT NULL,
	`published_description` text NOT NULL,
	`published_features` text NOT NULL,
	`published_display_order` integer DEFAULT 0 NOT NULL,
	`published_is_visible` integer DEFAULT 1 NOT NULL,
	`draft_package_name` text NOT NULL,
	`draft_price_display` text NOT NULL,
	`draft_cadence_label` text DEFAULT 'One-time illustrative demo pricing' NOT NULL,
	`draft_badge_label` text,
	`draft_is_popular` integer DEFAULT 0 NOT NULL,
	`draft_description` text NOT NULL,
	`draft_features` text NOT NULL,
	`draft_display_order` integer DEFAULT 0 NOT NULL,
	`draft_is_visible` integer DEFAULT 1 NOT NULL,
	`is_demo_pricing` integer DEFAULT 1 NOT NULL,
	`concurrency_token` text DEFAULT '' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `pricing_packages_service_idx` ON `pricing_packages` (`service_id`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_code` text NOT NULL,
	`category` text NOT NULL,
	`external_store_url` text DEFAULT 'https://digitalhub.lk' NOT NULL,
	`is_subsidiary_flagship` integer DEFAULT 0 NOT NULL,
	`published_title` text NOT NULL,
	`published_tagline` text NOT NULL,
	`published_description` text NOT NULL,
	`published_pricing_note` text,
	`published_display_order` integer DEFAULT 0 NOT NULL,
	`published_is_visible` integer DEFAULT 1 NOT NULL,
	`draft_title` text NOT NULL,
	`draft_tagline` text NOT NULL,
	`draft_description` text NOT NULL,
	`draft_pricing_note` text,
	`draft_display_order` integer DEFAULT 0 NOT NULL,
	`draft_is_visible` integer DEFAULT 1 NOT NULL,
	`concurrency_token` text DEFAULT '' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_product_code_unique` ON `products` (`product_code`);--> statement-breakpoint
CREATE TABLE `services` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`service_code` text NOT NULL,
	`icon_name` text DEFAULT 'Code2' NOT NULL,
	`published_title` text NOT NULL,
	`published_short_title` text NOT NULL,
	`published_tagline` text NOT NULL,
	`published_description` text NOT NULL,
	`published_sub_services` text NOT NULL,
	`published_features` text NOT NULL,
	`published_display_order` integer DEFAULT 0 NOT NULL,
	`published_is_visible` integer DEFAULT 1 NOT NULL,
	`draft_title` text NOT NULL,
	`draft_short_title` text NOT NULL,
	`draft_tagline` text NOT NULL,
	`draft_description` text NOT NULL,
	`draft_sub_services` text NOT NULL,
	`draft_features` text NOT NULL,
	`draft_display_order` integer DEFAULT 0 NOT NULL,
	`draft_is_visible` integer DEFAULT 1 NOT NULL,
	`concurrency_token` text DEFAULT '' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `services_service_code_unique` ON `services` (`service_code`);--> statement-breakpoint
CREATE TABLE `site_settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`setting_key` text NOT NULL,
	`published_value` text NOT NULL,
	`draft_value` text NOT NULL,
	`group_name` text DEFAULT 'general' NOT NULL,
	`has_unpublished_changes` integer DEFAULT 0 NOT NULL,
	`last_published_at` text DEFAULT (datetime('now')) NOT NULL,
	`draft_updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_settings_setting_key_unique` ON `site_settings` (`setting_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `site_settings_key_idx` ON `site_settings` (`setting_key`);