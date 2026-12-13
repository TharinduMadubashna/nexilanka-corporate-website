const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));
const db = new Database(path.join(__dirname, '..', 'data', 'nexilanka_cms.db'), { readonly: false });

async function run() {
  const orig = db.prepare("SELECT published_is_visible, draft_is_visible FROM page_sections WHERE section_key = 'stats_counter'").get();
  console.log('Original visibility:', orig);

  try {
    db.prepare("UPDATE page_sections SET published_is_visible = 0 WHERE section_key = 'stats_counter'").run();
    db.pragma('wal_checkpoint(RESTART)');

    const res = await fetch('http://localhost:3001/');
    const text = await res.text();
    const hasMeasured = text.includes('MEASURED IMPACT');
    const hasNumbers = text.includes('Numbers That Reflect Our Commitment');
    console.log('Result when published_is_visible = 0:');
    console.log('  Includes MEASURED IMPACT?:', hasMeasured);
    console.log('  Includes Numbers That Reflect...?:', hasNumbers);
  } finally {
    db.prepare("UPDATE page_sections SET published_is_visible = ? WHERE section_key = 'stats_counter'").run(orig.published_is_visible);
    db.pragma('wal_checkpoint(RESTART)');
    console.log('Restored visibility to:', orig.published_is_visible);
  }
}

run().catch(console.error);
