const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));
const db = new Database(path.join(__dirname, '..', 'data', 'nexilanka_cms.db'), { readonly: true });
console.log(db.prepare("PRAGMA table_info(page_sections)").all());
