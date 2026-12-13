import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { ALL_14_TABLES } from '../src/lib/db/schema';
import { SERVICE_CATEGORIES, PORTFOLIO_PROJECTS } from '../src/data/servicesData';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'nexilanka_cms.db');
const MIGRATION_SQL_PATH = path.join(process.cwd(), 'drizzle', '0000_ambitious_leopardon.sql');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

console.log('=== NEXILANKA CMS: STATIC DATA MIGRATION & SEEDING ===');
console.log(`Database path: ${DB_PATH}`);

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// STEP 1: Execute SQL Schema Migration
console.log('1. Executing initial Drizzle SQL schema...');
const migrationSql = fs.readFileSync(MIGRATION_SQL_PATH, 'utf8');
const statements = migrationSql
  .split('--> statement-breakpoint')
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

db.transaction(() => {
  for (const statement of statements) {
    db.exec(statement);
  }
})();
console.log(`Schema applied successfully (${statements.length} DDL statements).`);

// STEP 2: Seed Initial Super-Admin User
console.log('2. Seeding initial Super-Admin user...');
const adminExists = db.prepare('SELECT id FROM admin_users WHERE username = ?').get('superadmin');
let superAdminId = 1;
if (!adminExists) {
  // SHA-256 hashed password placeholder for setup
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.createHash('sha256').update('Nexilanka@Admin2026!' + salt).digest('hex') + ':' + salt;
  const insertAdmin = db.prepare(`
    INSERT INTO admin_users (username, email, password_hash, full_name, role, is_active)
    VALUES (?, ?, ?, ?, 'super_admin', 1)
  `);
  const res = insertAdmin.run('superadmin', 'admin@nexilanka.lk', hash, 'Nexilanka Super Administrator');
  superAdminId = Number(res.lastInsertRowid);
  console.log(`Super-Admin created with ID: ${superAdminId}`);
} else {
  console.log('Super-Admin user already exists.');
}

// STEP 3: Seed Global Site Settings
console.log('3. Seeding site settings (including WhatsApp & branding)...');
const settingsToSeed = [
  { key: 'site_name', pub: 'Nexilanka International (Pvt) Ltd', draft: 'Nexilanka International (Pvt) Ltd', group: 'general' },
  { key: 'site_tagline', pub: 'Engineering Modern Digital Excellence', draft: 'Engineering Modern Digital Excellence', group: 'general' },
  { key: 'primary_email', pub: 'info@nexilanka.lk', draft: 'info@nexilanka.lk', group: 'contact' },
  { key: 'hotline_phone', pub: '+94 11 234 5678', draft: '+94 11 234 5678', group: 'contact' },
  { key: 'whatsapp_number', pub: '+94771234567', draft: '+94771234567', group: 'whatsapp' },
  { key: 'whatsapp_default_message', pub: 'Hello Nexilanka team, I would like to inquire about your digital services.', draft: 'Hello Nexilanka team, I would like to inquire about your digital services.', group: 'whatsapp' },
  { key: 'whatsapp_widget_active', pub: '1', draft: '1', group: 'whatsapp' },
  { key: 'headquarters_address', pub: 'Level 14, World Trade Center, Colombo 01, Sri Lanka', draft: 'Level 14, World Trade Center, Colombo 01, Sri Lanka', group: 'contact' },
  { key: 'digitalhub_url', pub: 'https://digitalhub.lk', draft: 'https://digitalhub.lk', group: 'subsidiary' },
];

const insertSetting = db.prepare(`
  INSERT OR IGNORE INTO site_settings (setting_key, published_value, draft_value, group_name)
  VALUES (?, ?, ?, ?)
`);
for (const s of settingsToSeed) {
  insertSetting.run(s.key, s.pub, s.draft, s.group);
}

// STEP 4: Seed Pages (8 Core Routes)
console.log('4. Seeding 8 core website pages...');
const pagesToSeed = [
  { slug: '/', title: 'Home — Nexilanka International', metaTitle: 'Nexilanka International | Digital Solutions & Software', metaDesc: 'Enterprise software, web development, IT solutions, and genuine software licensing in Sri Lanka.' },
  { slug: '/about', title: 'About Us — Nexilanka International', metaTitle: 'About Nexilanka | Corporate History & Values', metaDesc: 'Discover Nexilanka International corporate profile, team, and technology excellence.' },
  { slug: '/services', title: 'Services — Nexilanka International', metaTitle: 'Services & Solutions | Nexilanka International', metaDesc: 'Web engineering, digital marketing, graphic design, business email, and cloud IT solutions.' },
  { slug: '/careers', title: 'Careers — Nexilanka International', metaTitle: 'Careers at Nexilanka | Build the Future With Us', metaDesc: 'Explore career opportunities in software engineering, UI/UX design, and digital operations at Nexilanka International in Sri Lanka.' },
  { slug: '/portfolio', title: 'Portfolio & Case Studies — Nexilanka International', metaTitle: 'Portfolio & Concept Demos | Nexilanka International', metaDesc: 'Explore enterprise digital projects, luxury portals, and logistics platforms.' },
  { slug: '/products', title: 'Products & Platforms — Nexilanka International', metaTitle: 'Digital Products & Ecosystem | Nexilanka International', metaDesc: 'Software platforms and licensing services operated by Nexilanka International.' },
  { slug: '/insights', title: 'Insights & Perspectives — Nexilanka International', metaTitle: 'Insights & Technology Perspectives | Nexilanka International', metaDesc: 'Authoritative analysis and engineering insights on web development, authentic licensing, and cloud solutions.' },
  { slug: '/contact', title: 'Contact Us — Nexilanka International', metaTitle: 'Contact Nexilanka | RFP & Project Inquiries', metaDesc: 'Get in touch with Nexilanka International for enterprise proposals and inquiries.' },
];

const insertPage = db.prepare(`
  INSERT OR IGNORE INTO pages (slug, title, published_meta_title, published_meta_description, draft_meta_title, draft_meta_description)
  VALUES (?, ?, ?, ?, ?, ?)
`);

for (const p of pagesToSeed) {
  insertPage.run(p.slug, p.title, p.metaTitle, p.metaDesc, p.metaTitle, p.metaDesc);
}

// STEP 5: Seed 14 Page Sections for Modular CMS Editing
console.log('5. Seeding 14 page sections across homepage and inner pages...');
const homePage = db.prepare('SELECT id FROM pages WHERE slug = ?').get('/') as { id: number };
const aboutPage = db.prepare('SELECT id FROM pages WHERE slug = ?').get('/about') as { id: number };
const servicesPage = db.prepare('SELECT id FROM pages WHERE slug = ?').get('/services') as { id: number };
const contactPage = db.prepare('SELECT id FROM pages WHERE slug = ?').get('/contact') as { id: number };

const sectionsToSeed = [
  // Homepage Sections (7)
  { pageId: homePage.id, key: 'hero', name: 'Homepage Hero Banner', badge: 'NEXT-GENERATION DIGITAL EXCELLENCE', heading: 'Enterprise Technology & Modern Digital Solutions', sub: 'We build high-performance web applications, scalable cloud infrastructure, and deliver genuine software licensing for forward-thinking enterprises.', order: 1 },
  { pageId: homePage.id, key: 'services_overview', name: 'Homepage Services Overview', badge: 'CORE CAPABILITIES', heading: 'Specialized Enterprise Technology Services', sub: 'Explore our comprehensive technology pillars engineered to scale modern organizations.', order: 2 },
  { pageId: homePage.id, key: 'featured_products', name: 'Homepage Flagship Platform', badge: 'SUBSIDIARY FLAGSHIP', heading: 'Digital Hub — Genuine Software Licensing', sub: 'Sri Lanka’s dedicated e-commerce platform for authentic licenses and subscriptions.', order: 3 },
  { pageId: homePage.id, key: 'portfolio_preview', name: 'Homepage Showcase Projects', badge: 'PROVEN EXECUTION', heading: 'Engineered for Performance & Scalability', sub: 'A selection of conceptual prototypes and production-grade architectures.', order: 4 },
  { pageId: homePage.id, key: 'why_choose_us', name: 'Homepage Corporate Differentiators', badge: 'WHY NEXILANKA', heading: 'Built on Integrity, Reliability, and Engineering Rigor', sub: 'Dedicated SLAs, transparent pricing, and world-class cloud engineering.', order: 5 },
  { pageId: homePage.id, key: 'stats_counter', name: 'Homepage Metrics Counter', badge: 'MEASURED IMPACT', heading: 'Numbers That Reflect Our Commitment', sub: 'Key operational metrics and platform reliability figures.', order: 6 },
  { pageId: homePage.id, key: 'cta_banner', name: 'Homepage Final Call to Action', badge: 'GET STARTED TODAY', heading: 'Ready to Transform Your Digital Infrastructure?', sub: 'Schedule a discovery session with our senior technology team.', order: 7 },

  // About Page Sections (3)
  { pageId: aboutPage.id, key: 'about_intro', name: 'About Intro & Vision', badge: 'OUR STORY', heading: 'Empowering Sri Lankan & Global Enterprises', sub: 'Founded to deliver uncompromising digital engineering and authentic software licensing.', order: 1 },
  { pageId: aboutPage.id, key: 'core_values', name: 'Corporate Values', badge: 'PRINCIPLES', heading: 'Engineering Precision & Unconditional Transparency', sub: 'How we build, deploy, and support client platforms.', order: 2 },
  { pageId: aboutPage.id, key: 'leadership', name: 'Executive Leadership', badge: 'LEADERSHIP', heading: 'Led by Technology & Operations Specialists', sub: 'Decades of combined engineering and advisory experience.', order: 3 },

  // Services Page Sections (2)
  { pageId: servicesPage.id, key: 'services_hero', name: 'Services Header Banner', badge: 'WHAT WE OFFER', heading: 'Full-Spectrum Digital & Cloud Solutions', sub: 'From web architecture to infrastructure advisory, we cover the full engineering lifecycle.', order: 1 },
  { pageId: servicesPage.id, key: 'services_process', name: 'Engineering Process', badge: 'METHODOLOGY', heading: 'How We Deliver High-Value Outcomes', sub: 'Discovery, architecture blueprint, staging verification, and production launch.', order: 2 },

  // Contact Page Sections (2)
  { pageId: contactPage.id, key: 'contact_intro', name: 'Contact Header & Direct Lines', badge: 'CONNECT WITH US', heading: 'Start Your Project Conversation', sub: 'Submit an RFP or speak directly with our solutions architecture desk.', order: 1 },
  { pageId: contactPage.id, key: 'contact_faq', name: 'Inquiry FAQ & Timelines', badge: 'COMMON QUESTIONS', heading: 'Frequently Asked Questions', sub: 'Everything you need to know about proposals, SLAs, and onboarding.', order: 2 },
];

const insertSection = db.prepare(`
  INSERT OR IGNORE INTO page_sections (
    page_id, section_key, section_name,
    published_badge_text, published_heading, published_subheading,
    draft_badge_text, draft_heading, draft_subheading,
    published_display_order, draft_display_order,
    concurrency_token
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const sec of sectionsToSeed) {
  insertSection.run(
    sec.pageId, sec.key, sec.name,
    sec.badge, sec.heading, sec.sub,
    sec.badge, sec.heading, sec.sub,
    sec.order, sec.order,
    crypto.randomUUID()
  );
}

// STEP 6: Seed 5 Core Service Pillars and 15 Pricing Packages
console.log('6. Seeding 5 service pillars and 15 pricing packages...');
const insertService = db.prepare(`
  INSERT OR IGNORE INTO services (
    service_code, icon_name,
    published_title, published_short_title, published_tagline, published_description,
    published_sub_services, published_features,
    draft_title, draft_short_title, draft_tagline, draft_description,
    draft_sub_services, draft_features,
    concurrency_token
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertPackage = db.prepare(`
  INSERT OR IGNORE INTO pricing_packages (
    service_id,
    published_package_name, published_price_display, published_cadence_label, published_badge_label, published_is_popular, published_description, published_features,
    draft_package_name, draft_price_display, draft_cadence_label, draft_badge_label, draft_is_popular, draft_description, draft_features,
    concurrency_token
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const cat of SERVICE_CATEGORIES) {
  insertService.run(
    cat.id, cat.iconName,
    cat.title, cat.shortTitle, cat.tagline, cat.description,
    JSON.stringify(cat.subServices), JSON.stringify(cat.features),
    cat.title, cat.shortTitle, cat.tagline, cat.description,
    JSON.stringify(cat.subServices), JSON.stringify(cat.features),
    crypto.randomUUID()
  );

  const serviceRow = db.prepare('SELECT id FROM services WHERE service_code = ?').get(cat.id) as { id: number };

  for (const pkg of cat.packages) {
    insertPackage.run(
      serviceRow.id,
      pkg.name, pkg.price, pkg.cadence || 'One-time illustrative demo pricing', pkg.badge || null, pkg.popular ? 1 : 0, pkg.desc, JSON.stringify(pkg.features),
      pkg.name, pkg.price, pkg.cadence || 'One-time illustrative demo pricing', pkg.badge || null, pkg.popular ? 1 : 0, pkg.desc, JSON.stringify(pkg.features),
      crypto.randomUUID()
    );
  }
}

// STEP 7: Seed 6 Portfolio Projects
console.log('7. Seeding 6 portfolio projects...');
const insertPortfolio = db.prepare(`
  INSERT OR IGNORE INTO portfolio_projects (
    project_code, category, service_code, accent_color, mockup_preset,
    published_title, published_tagline, published_description, published_badge_label, published_tags, published_deliverables, published_stats,
    draft_title, draft_tagline, draft_description, draft_badge_label, draft_tags, draft_deliverables, draft_stats,
    concurrency_token
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const p of PORTFOLIO_PROJECTS) {
  insertPortfolio.run(
    p.id, p.category, p.serviceId, p.accentColor, 'browser',
    p.title, p.tagline, p.description, p.badge, JSON.stringify(p.tags), JSON.stringify(p.deliverables), JSON.stringify(p.stats),
    p.title, p.tagline, p.description, p.badge, JSON.stringify(p.tags), JSON.stringify(p.deliverables), JSON.stringify(p.stats),
    crypto.randomUUID()
  );
}

// STEP 8: Seed 4 Products
console.log('8. Seeding 4 software products...');
const productsToSeed = [
  { code: 'digitalhub-flagship', cat: 'Software Licensing Platform', title: 'Digital Hub (digitalhub.lk)', tag: 'Sri Lanka’s Premier Software & Cloud Subscriptions Platform', desc: 'Secure online store providing genuine activation keys and direct subscription upgrades with local billing support.', url: 'https://digitalhub.lk', flag: 1 },
  { code: 'os-productivity', cat: 'Operating Systems & Office', title: 'Windows & Microsoft 365 Suites', tag: 'Authentic OS & Productivity Licensing', desc: 'Lifetime licenses and business enterprise subscriptions for Windows 11 Pro, Office Pro Plus, and Microsoft 365.', url: 'https://digitalhub.lk', flag: 0 },
  { code: 'creative-design', cat: 'Creative & Video Media', title: 'Adobe Creative Cloud & Pro Design Tools', tag: 'Professional Creative Cloud Subscriptions', desc: 'Official subscriptions for Adobe All Apps, Canva Pro, and CapCut Pro with verified account activations.', url: 'https://digitalhub.lk', flag: 0 },
  { code: 'cad-engineering', cat: 'Engineering & 3D Drafting', title: 'AutoCAD, Revit & Technical Suites', tag: 'Architecture & Technical Engineering Licenses', desc: 'Commercial and educational drafting software suites for civil engineers, architects, and designers.', url: 'https://digitalhub.lk', flag: 0 },
];

const insertProduct = db.prepare(`
  INSERT OR IGNORE INTO products (
    product_code, category, external_store_url, is_subsidiary_flagship,
    published_title, published_tagline, published_description,
    draft_title, draft_tagline, draft_description,
    concurrency_token
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const pr of productsToSeed) {
  insertProduct.run(
    pr.code, pr.cat, pr.url, pr.flag,
    pr.title, pr.tag, pr.desc,
    pr.title, pr.tag, pr.desc,
    crypto.randomUUID()
  );
}

// STEP 9: Seed 4 Insights Articles
console.log('9. Seeding 4 insights articles...');
const articlesToSeed = [
  { slug: 'why-modern-web-architecture-matters', cat: 'Engineering', read: '4 min read', title: 'Why Modern Web Architecture & Static Site Generation Matter for Growing Businesses', excerpt: 'An exploration of how Next.js, Edge distribution, and Static Site Generation reduce infrastructure overhead while delivering sub-second page performance.' },
  { slug: 'genuine-software-licensing-sri-lanka', cat: 'Licensing', read: '5 min read', title: 'Navigating Genuine Software Licensing in Sri Lanka: Best Practices for Businesses', excerpt: 'Why authentic software licenses protect organizations from security vulnerabilities, audit penalties, and productivity disruptions.' },
  { slug: 'designing-for-multi-device-consistency', cat: 'UI/UX Design', read: '6 min read', title: 'Designing for Multi-Device Consistency: From 375px Mobile Viewports to 4K Displays', excerpt: 'How a disciplined design system with responsive typography and touch-first principles ensures flawless user experiences across all devices.' },
  { slug: 'building-resilient-cloud-workflows', cat: 'Cloud & Security', read: '4 min read', title: 'Building Resilient Cloud Workflows: Security Headers and Edge Defense', excerpt: 'Implementing essential HTTP security headers (CSP, HSTS, X-Frame-Options) and rate-limiting safeguards on corporate web applications.' },
];

const insertArticle = db.prepare(`
  INSERT OR IGNORE INTO articles (
    slug, category, read_time,
    published_title, published_excerpt, published_content_markdown,
    draft_title, draft_excerpt, draft_content_markdown,
    concurrency_token
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const a of articlesToSeed) {
  insertArticle.run(
    a.slug, a.cat, a.read,
    a.title, a.excerpt, `# ${a.title}\n\n${a.excerpt}\n\nContent rendered dynamically from Nexilanka CMS.`,
    a.title, a.excerpt, `# ${a.title}\n\n${a.excerpt}\n\nContent rendered dynamically from Nexilanka CMS.`,
    crypto.randomUUID()
  );
}

// STEP 10: Initial Audit Log Entry
console.log('10. Logging initial database migration audit event...');
db.prepare(`
  INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address)
  VALUES (?, 'DATABASE_MIGRATION', 'system', 'all_14_tables', 'Initial static data migration executed successfully with dual-payload seeding', '127.0.0.1')
`).run(superAdminId);

db.close();
console.log('=== MIGRATION & SEEDING COMPLETED SUCCESSFULLY ===');
