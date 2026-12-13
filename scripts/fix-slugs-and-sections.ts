import Database from 'better-sqlite3';
import path from 'path';
import crypto from 'crypto';

const DB_PATH = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

console.log('=== APPLYING SLUG AND SECTION FIXES ===');

const fixTransaction = db.transaction(() => {
  // 1. Fix slugs in pages table
  console.log('1. Updating /packages -> /careers in pages table...');
  db.prepare(`
    UPDATE pages
    SET slug = '/careers',
        title = 'Careers — Nexilanka International',
        published_meta_title = 'Careers at Nexilanka | Build the Future With Us',
        published_meta_description = 'Explore career opportunities in software engineering, UI/UX design, and digital operations at Nexilanka International in Sri Lanka.',
        draft_meta_title = 'Careers at Nexilanka | Build the Future With Us',
        draft_meta_description = 'Explore career opportunities in software engineering, UI/UX design, and digital operations at Nexilanka International in Sri Lanka.',
        draft_updated_at = datetime('now')
    WHERE slug = '/packages' OR id = 4
  `).run();

  console.log('2. Updating /blog -> /insights in pages table...');
  db.prepare(`
    UPDATE pages
    SET slug = '/insights',
        title = 'Insights & Perspectives — Nexilanka International',
        published_meta_title = 'Insights & Technology Perspectives | Nexilanka International',
        published_meta_description = 'Authoritative analysis and engineering insights on web development, authentic licensing, and cloud solutions.',
        draft_meta_title = 'Insights & Technology Perspectives | Nexilanka International',
        draft_meta_description = 'Authoritative analysis and engineering insights on web development, authentic licensing, and cloud solutions.',
        draft_updated_at = datetime('now')
    WHERE slug = '/blog' OR id = 7
  `).run();

  // 2. Insert sections for pages with 0 sections (Pages 4, 5, 6, 7)
  const newSections = [
    // Page 4: /careers
    {
      pageId: 4,
      sectionKey: 'careers_hero',
      sectionName: 'Careers Header & Openings',
      badge: 'JOIN OUR TEAM',
      heading: 'Build the Future of Digital Solutions With Us',
      sub: 'Join our growing multidisciplinary engineering and design team in Sri Lanka.',
      body: 'We are looking for passionate engineers, designers, and operational problem solvers committed to technical quality.',
      order: 1
    },
    {
      pageId: 4,
      sectionKey: 'careers_culture',
      sectionName: 'Engineering Culture & Benefits',
      badge: 'LIFE AT NEXILANKA',
      heading: 'Impact, Autonomy, and Continuous Learning',
      sub: 'Explore how our engineering teams work on real-world digital architectures.',
      body: 'We foster continuous technical education, flexible remote arrangements, and cross-functional engineering autonomy.',
      order: 2
    },
    // Page 5: /portfolio
    {
      pageId: 5,
      sectionKey: 'portfolio_hero',
      sectionName: 'Portfolio Header & Showcase',
      badge: 'INTERACTIVE DEMONSTRATIONS',
      heading: 'Concept Portfolio & Technical Showcases',
      sub: 'Explore realistic digital architecture, responsive web applications, and enterprise platforms.',
      body: 'Conceptual demonstrations illustrating design quality, responsive layout systems, and fullstack implementation standards.',
      order: 1
    },
    {
      pageId: 5,
      sectionKey: 'portfolio_case_studies',
      sectionName: 'Featured Case Studies',
      badge: 'ENGINEERING HIGHLIGHTS',
      heading: 'Demonstrating Fullstack Craftsmanship',
      sub: 'Detailed architectural walkthroughs, deliverables, and performance benchmarks.',
      body: 'Review realistic concept architectures across web applications, logistics platforms, and design systems.',
      order: 2
    },
    // Page 6: /products
    {
      pageId: 6,
      sectionKey: 'products_hero',
      sectionName: 'Products & Platforms Header',
      badge: 'PRODUCTS & ECOSYSTEM',
      heading: 'Digital Platforms & Software Solutions',
      sub: 'Discover the consumer and commercial digital platforms operated by Nexilanka International.',
      body: 'Nexilanka operates specialized platforms designed to streamline software distribution and digital service delivery.',
      order: 1
    },
    {
      pageId: 6,
      sectionKey: 'products_flagship',
      sectionName: 'Flagship Platform — Digital Hub',
      badge: 'FLAGSHIP PLATFORM',
      heading: 'Digital Hub (digitalhub.lk)',
      sub: 'Sri Lanka’s dedicated e-commerce platform for authentic licenses and subscriptions.',
      body: 'Facilitating authentic developer tools, office software suites, and cloud productivity subscriptions.',
      order: 2
    },
    // Page 7: /insights
    {
      pageId: 7,
      sectionKey: 'insights_hero',
      sectionName: 'Insights & Perspectives Header',
      badge: 'INSIGHTS & PERSPECTIVES',
      heading: 'Authoritative Technology & Engineering Perspectives',
      sub: 'Insights, best practices, and architectural principles from our engineering team.',
      body: 'Thought leadership and engineering writeups covering modern TypeScript, cloud deployment, and software licensing.',
      order: 1
    },
    {
      pageId: 7,
      sectionKey: 'insights_featured',
      sectionName: 'Featured Industry Articles',
      badge: 'EDITORIAL DESK',
      heading: 'In-Depth Technical & Business Analysis',
      sub: 'Deep dives into modern web architecture, genuine software licensing, and cloud security.',
      body: 'Comprehensive breakdowns of software architecture decisions and industry trends.',
      order: 2
    }
  ];

  const insertSection = db.prepare(`
    INSERT INTO page_sections (
      page_id, section_key, section_name,
      published_badge_text, published_heading, published_subheading, published_content_body,
      draft_badge_text, draft_heading, draft_subheading, draft_content_body,
      published_display_order, draft_display_order,
      published_is_visible, draft_is_visible,
      concurrency_token, has_unpublished_changes
    ) VALUES (
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?,
      1, 1,
      ?, 0
    )
  `);

  for (const s of newSections) {
    const existing = db.prepare('SELECT id FROM page_sections WHERE page_id = ? AND section_key = ?').get(s.pageId, s.sectionKey);
    if (!existing) {
      const token = crypto.randomUUID();
      insertSection.run(
        s.pageId, s.sectionKey, s.sectionName,
        s.badge, s.heading, s.sub, s.body,
        s.badge, s.heading, s.sub, s.body,
        s.order, s.order,
        token
      );
      console.log(`Inserted section: ${s.sectionKey} for page_id ${s.pageId}`);
    } else {
      console.log(`Section ${s.sectionKey} already exists for page_id ${s.pageId}`);
    }
  }
});

fixTransaction();

console.log('\n--- VERIFICATION OF PAGES ---');
console.table(db.prepare('SELECT id, slug, title FROM pages').all());

console.log('\n--- VERIFICATION OF SECTION COUNTS PER PAGE ---');
console.table(db.prepare(`
  SELECT p.id, p.slug, p.title, COUNT(s.id) as section_count
  FROM pages p
  LEFT JOIN page_sections s ON p.id = s.page_id
  GROUP BY p.id
`).all());

db.close();
console.log('✅ ALL SLUG AND SECTION FIXES COMMITTED SUCCESSFULLY.');
