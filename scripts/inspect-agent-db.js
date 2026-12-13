const Database = require('C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/node_modules/better-sqlite3');
const db = new Database('C:/Users/Dell/OpenBot/Shared/Data/agent-data.db');

console.log('=== Tables in agent-data.db ===');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log(tables.map(t => t.name));

for (const t of tables) {
  if (t.name.startsWith('sqlite_')) continue;
  const count = db.prepare(`SELECT COUNT(*) as c FROM ${t.name}`).get().c;
  console.log(`\nTable: ${t.name} (${count} rows)`);
  const rows = db.prepare(`SELECT * FROM ${t.name} LIMIT 5`).all();
  console.log(rows);
}
