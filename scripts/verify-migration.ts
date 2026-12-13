import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { ALL_14_TABLES } from '../src/lib/db/schema';

const DB_PATH = path.join(process.cwd(), 'data', 'nexilanka_cms.db');

console.log('=== NEXILANKA CMS: MIGRATION VERIFICATION AUDIT ===');
console.log(`Auditing database: ${DB_PATH}`);

if (!fs.existsSync(DB_PATH)) {
  console.error(`FATAL: Database file does not exist at ${DB_PATH}`);
  process.exit(1);
}

const db = new Database(DB_PATH, { readonly: true });

// 1. Table Existence Check across ALL 14 TABLES
console.log('\n--- 1. Table Existence Verification (ALL_14_TABLES) ---');
const tableRows = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[];
const existingTableNames = new Set(tableRows.map((r) => r.name));

let allTablesFound = true;
const tableCounts: Record<string, number> = {};

for (const tableName of ALL_14_TABLES) {
  const exists = existingTableNames.has(tableName);
  if (!exists) {
    console.error(`❌ MISSING TABLE: '${tableName}' does not exist in database!`);
    allTablesFound = false;
  } else {
    const countRow = db.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get() as { count: number };
    tableCounts[tableName] = countRow.count;
    console.log(`✅ Table '${tableName}': EXISTS (${countRow.count} rows)`);
  }
}

// 2. Expected Seed Count Assertions
console.log('\n--- 2. Content Entity Population Checks ---');
const expectedCounts: Record<string, number> = {
  admin_users: 1,
  site_settings: 9,
  pages: 8,
  page_sections: 14,
  services: 5,
  pricing_packages: 15,
  portfolio_projects: 6,
  products: 4,
  articles: 4,
  admin_audit_logs: 1,
};

let countsAccurate = true;
for (const [table, expected] of Object.entries(expectedCounts)) {
  const actual = tableCounts[table] || 0;
  if (actual < expected) {
    console.error(`❌ Under-populated table '${table}': expected at least ${expected}, got ${actual}`);
    countsAccurate = false;
  } else {
    console.log(`✅ Entity count for '${table}': ${actual} (expected >= ${expected})`);
  }
}

// 3. Dual-Payload Initialization & Concurrency Token Check
console.log('\n--- 3. Dual-Payload & OCC Concurrency Integrity Checks ---');
// Verify page sections have matching draft and published headings and non-empty tokens
const sectionRows = db.prepare('SELECT id, section_key, published_heading, draft_heading, concurrency_token FROM page_sections').all() as any[];
let dualPayloadValid = true;
for (const sec of sectionRows) {
  if (!sec.published_heading || !sec.draft_heading || sec.published_heading !== sec.draft_heading) {
    console.error(`❌ Section ID ${sec.id} (${sec.section_key}) dual payload mismatch!`);
    dualPayloadValid = false;
  }
  if (!sec.concurrency_token || sec.concurrency_token.length < 10) {
    console.error(`❌ Section ID ${sec.id} missing valid concurrency token!`);
    dualPayloadValid = false;
  }
}
if (dualPayloadValid) {
  console.log(`✅ Dual-payload initialization verified across all ${sectionRows.length} page sections.`);
  console.log(`✅ Concurrency tokens verified across all ${sectionRows.length} page sections.`);
}

// 4. Foreign Key Integrity Check
console.log('\n--- 4. PRAGMA foreign_key_check ---');
const fkViolations = db.pragma('foreign_key_check') as any[];
const fkPassed = fkViolations.length === 0;
if (fkPassed) {
  console.log('✅ Foreign key integrity passed: 0 orphaned references.');
} else {
  console.error(`❌ Foreign key check failed: ${fkViolations.length} violations detected!`, fkViolations);
}

// 5. PRAGMA integrity_check (Multi-row evaluation)
console.log('\n--- 5. PRAGMA integrity_check ---');
const integrityRows = db.pragma('integrity_check') as { integrity_check: string }[];
const integrityPassed = integrityRows.length === 1 && integrityRows[0].integrity_check === 'ok';
if (integrityPassed) {
  console.log('✅ Database integrity check passed: 0 corruptions.');
} else {
  console.error('❌ Database corruption detected:', integrityRows);
}

db.close();

// Final Verdict
console.log('\n======================================================');
const overallSuccess = allTablesFound && countsAccurate && dualPayloadValid && fkPassed && integrityPassed;
if (overallSuccess) {
  console.log('🎉 VERIFICATION VERDICT: ALL 14 TABLES VERIFIED 100% HEALTHY');
  console.log('======================================================');
  process.exit(0);
} else {
  console.error('💥 VERIFICATION VERDICT: AUDIT FAILED WITH DEFECTS');
  console.log('======================================================');
  process.exit(1);
}
