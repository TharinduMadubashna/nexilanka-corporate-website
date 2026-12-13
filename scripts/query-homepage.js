const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));
const db = new Database(path.join(__dirname, '..', 'data', 'nexilanka_cms.db'), { readonly: true });
const sections = db.prepare(`
  SELECT ps.id, p.slug, ps.section_key, ps.published_display_order,
         ps.published_badge_text, ps.published_heading, ps.published_subheading, ps.published_is_visible,
         ps.draft_badge_text, ps.draft_heading, ps.draft_subheading, ps.draft_is_visible,
         ps.concurrency_token
  FROM page_sections ps
  JOIN pages p ON ps.page_id = p.id
  WHERE p.slug = '/'
  ORDER BY ps.published_display_order ASC
`).all();
console.log(JSON.stringify(sections, null, 2));
