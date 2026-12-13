const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, '../data/nexilanka_cms.db');
const db = new Database(dbPath);

const pages = db.prepare('SELECT id, slug, title FROM pages ORDER BY id').all();
const pageMap = new Map(pages.map(p => [p.id, p]));

const sections = db.prepare('SELECT id, page_id, section_key, section_name, published_heading, published_is_visible, published_custom_styles FROM page_sections ORDER BY page_id, published_display_order').all();

console.log('================================================================');
console.log('ALL 22 PAGE SECTIONS IN DATABASE & CUSTOMIZATION CONFIGURATION');
console.log('================================================================');

sections.forEach(s => {
  const page = pageMap.get(s.page_id) || { slug: 'unknown' };
  let cs = null;
  try {
    cs = s.published_custom_styles ? JSON.parse(s.published_custom_styles) : null;
  } catch (e) {
    cs = 'INVALID_JSON';
  }
  const hasBg = cs?.background ? true : false;
  const hasLayout = cs?.layout ? true : false;
  const hasMedia = cs?.media ? true : false;
  const hasMotion = cs?.motion ? true : false;
  const hasSpacing = cs?.spacing ? true : false;

  console.log(`ID: ${String(s.id).padEnd(2)} | Page: /${String(page.slug).padEnd(10)} | Key: ${s.section_key.padEnd(22)} | Visible: ${s.published_is_visible ? 'YES' : 'NO '} | Configured: [Bg:${hasBg ? 'YES' : 'NO '}, Layout:${hasLayout ? 'YES' : 'NO '}, Media:${hasMedia ? 'YES' : 'NO '}, Motion:${hasMotion ? 'YES' : 'NO '}, Spacing:${hasSpacing ? 'YES' : 'NO '}]`);
  if (cs) {
    console.log(`    CustomStyles: ${JSON.stringify(cs)}`);
  }
});
