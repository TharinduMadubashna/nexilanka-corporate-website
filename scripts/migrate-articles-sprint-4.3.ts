import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'data/nexilanka_cms.db');
const db = new Database(dbPath);

console.log('--- Migrating Articles Table for Sprint 4.3 ---');

const cols = (db.prepare('PRAGMA table_info(articles)').all() as any[]).map((c) => c.name);
console.log('Existing columns:', cols);

const newCols = [
  { name: 'published_tags', def: "TEXT NOT NULL DEFAULT '[]'" },
  { name: 'draft_tags', def: "TEXT NOT NULL DEFAULT '[]'" },
  { name: 'published_featured_image', def: "TEXT DEFAULT ''" },
  { name: 'draft_featured_image', def: "TEXT DEFAULT ''" },
  { name: 'published_meta_title', def: "TEXT DEFAULT ''" },
  { name: 'draft_meta_title', def: "TEXT DEFAULT ''" },
  { name: 'published_meta_description', def: "TEXT DEFAULT ''" },
  { name: 'draft_meta_description', def: "TEXT DEFAULT ''" },
];

for (const c of newCols) {
  if (!cols.includes(c.name)) {
    console.log(`Adding column: ${c.name}`);
    db.prepare(`ALTER TABLE articles ADD COLUMN ${c.name} ${c.def}`).run();
  } else {
    console.log(`Column already exists: ${c.name}`);
  }
}

// Seed tags and SEO metadata for existing articles if empty
const articles = db.prepare('SELECT id, slug, category, published_title, published_excerpt FROM articles').all() as any[];
for (const a of articles) {
  let tags: string[] = [];
  let featuredImg = '';
  const metaTitle = `${a.published_title} | Nexilanka Insights`;
  const metaDesc = a.published_excerpt;

  if (a.category === 'Engineering') {
    tags = ['Next.js', 'SSG', 'Web Architecture', 'Performance'];
    featuredImg = '/assets/insights/architecture.webp';
  } else if (a.category === 'Licensing') {
    tags = ['Software Licensing', 'Compliance', 'Digital Hub', 'Sri Lanka'];
    featuredImg = '/assets/insights/licensing.webp';
  } else if (a.category === 'UI/UX Design') {
    tags = ['UI/UX', 'Responsive Design', 'Mobile-First', 'Design Systems'];
    featuredImg = '/assets/insights/design.webp';
  } else if (a.category === 'Cloud & Security') {
    tags = ['Cloud Security', 'Security Headers', 'DevOps', 'Edge Defense'];
    featuredImg = '/assets/insights/cloud.webp';
  } else {
    tags = ['Technology', 'Insights'];
    featuredImg = '/assets/insights/default.webp';
  }

  db.prepare(`
    UPDATE articles SET
      published_tags = CASE WHEN published_tags = '[]' OR published_tags IS NULL THEN ? ELSE published_tags END,
      draft_tags = CASE WHEN draft_tags = '[]' OR draft_tags IS NULL THEN ? ELSE draft_tags END,
      published_featured_image = CASE WHEN published_featured_image = '' OR published_featured_image IS NULL THEN ? ELSE published_featured_image END,
      draft_featured_image = CASE WHEN draft_featured_image = '' OR draft_featured_image IS NULL THEN ? ELSE draft_featured_image END,
      published_meta_title = CASE WHEN published_meta_title = '' OR published_meta_title IS NULL THEN ? ELSE published_meta_title END,
      draft_meta_title = CASE WHEN draft_meta_title = '' OR draft_meta_title IS NULL THEN ? ELSE draft_meta_title END,
      published_meta_description = CASE WHEN published_meta_description = '' OR published_meta_description IS NULL THEN ? ELSE published_meta_description END,
      draft_meta_description = CASE WHEN draft_meta_description = '' OR draft_meta_description IS NULL THEN ? ELSE draft_meta_description END,
      published_at = CASE WHEN published_at IS NULL THEN '2026-11-15 00:00:00' ELSE published_at END
    WHERE id = ?
  `).run(
    JSON.stringify(tags),
    JSON.stringify(tags),
    featuredImg,
    featuredImg,
    metaTitle,
    metaTitle,
    metaDesc,
    metaDesc,
    a.id
  );
}

console.log('--- Migration Complete ---');
const sample = db.prepare('SELECT id, slug, published_title, published_tags, published_meta_title FROM articles WHERE id = 1').get();
console.log('Sample Article 1:', sample);
db.close();
