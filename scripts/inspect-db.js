const Database = require('better-sqlite3');
const db = new Database('data/nexilanka_cms.db');

console.log('=== Articles ===');
const arts = db.prepare('SELECT id, slug, category, published_title, published_featured_image FROM articles').all();
console.log(arts);

console.log('=== Page Sections ===');
const sections = db.prepare('SELECT id, page_path, section_key, published_heading, published_custom_styles FROM page_sections').all();
console.log('Total sections:', sections.length);
sections.forEach(s => {
  console.log(`[${s.id}] ${s.page_path} -> ${s.section_key} ("${s.published_heading}") | styles: ${s.published_custom_styles ? 'SET' : 'NULL'}`);
});
