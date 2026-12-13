const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));
const db = new Database(path.join(__dirname, '..', 'data', 'nexilanka_cms.db'), { readonly: false });

async function testVisibility() {
  const orig = db.prepare("SELECT published_is_visible, draft_is_visible FROM page_sections WHERE section_key = 'stats_counter'").get();
  console.log('Original visibility:', orig);

  try {
    // Set published_is_visible to 0
    db.prepare("UPDATE page_sections SET published_is_visible = 0 WHERE section_key = 'stats_counter'").run();
    
    // Fetch homepage
    const res = await fetch('http://localhost:3001/');
    const html = await res.text();
    const hasStats = html.includes('MEASURED IMPACT') || html.includes('Numbers That Reflect Our Commitment');
    console.log('With published_is_visible = 0, is stats section still in HTML?:', hasStats);
  } finally {
    // Restore
    db.prepare("UPDATE page_sections SET published_is_visible = ? WHERE section_key = 'stats_counter'").run(orig.published_is_visible);
    console.log('Restored visibility to:', orig.published_is_visible);
  }
}

testVisibility();
