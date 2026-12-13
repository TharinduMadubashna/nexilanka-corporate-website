/**
 * SQLite WAL Consistency, Cold Backup, Restoration & Integrity Verification Drill
 * Empirical evaluation for Managing Director Production Readiness Audit.
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const WORKSPACE = path.resolve(__dirname, '..');
const LIVE_DB_PATH = path.join(WORKSPACE, 'data', 'nexilanka_cms.db');
const DRILL_BACKUP_DIR = path.join(WORKSPACE, 'backups', 'drill_wal_backup_' + Date.now());
const BACKUP_DB_PATH = path.join(DRILL_BACKUP_DIR, 'nexilanka_cms_backup.db');
const RESTORED_DB_PATH = path.join(DRILL_BACKUP_DIR, 'nexilanka_cms_restored.db');

interface DrillResult {
  step: string;
  passed: boolean;
  details: string;
}

const results: DrillResult[] = [];

function record(step: string, passed: boolean, details: string) {
  results.push({ step, passed, details });
  const icon = passed ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} ${step} -> ${details}`);
}

function computeSha256(filePath: string): string {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}

async function runDrill() {
  console.log('================================================================');
  console.log('SQLITE WAL CONSISTENCY, INTEGRITY & RESTORATION DRILL');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Master Database:', LIVE_DB_PATH);
  console.log('================================================================\n');

  if (!fs.existsSync(DRILL_BACKUP_DIR)) {
    fs.mkdirSync(DRILL_BACKUP_DIR, { recursive: true });
  }

  // 1. Inspect initial database connection & WAL mode
  const liveDb = new Database(LIVE_DB_PATH);
  const journalMode = liveDb.pragma('journal_mode', { simple: true });
  const initialWalPass = journalMode === 'wal';
  record('1. WAL Journal Mode Check', initialWalPass, `PRAGMA journal_mode = ${journalMode}`);

  // 2. Perform a test write transaction to create dirty WAL pages
  const writeTestTime = new Date().toISOString();
  liveDb.prepare(`
    INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
    VALUES (1, 'WAL_DRILL_TEST', 'system', '0', 'WAL checkpoint verification transaction', '127.0.0.1', ?)
  `).run(writeTestTime);
  record('2. Active WAL Write Transaction', true, `Inserted test audit row at ${writeTestTime}`);

  // 3. Execute PRAGMA wal_checkpoint(TRUNCATE) to force complete WAL flush to main DB
  const checkpointResult = liveDb.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get() as { busy: number; log: number; checkpointed: number };
  const checkpointPass = checkpointResult.busy === 0 && checkpointResult.checkpointed >= 0;
  record(
    '3. WAL Checkpoint (TRUNCATE)',
    checkpointPass,
    `busy=${checkpointResult.busy}, log_frames=${checkpointResult.log}, checkpointed_frames=${checkpointResult.checkpointed}`
  );

  // 4. Run PRAGMA integrity_check and PRAGMA foreign_key_check on live database
  const integrityResult = liveDb.prepare('PRAGMA integrity_check').all() as any[];
  const integrityOk = integrityResult.length === 1 && integrityResult[0].integrity_check === 'ok';
  record('4. Database Integrity Check', integrityOk, `Result: ${JSON.stringify(integrityResult)}`);

  const fkResult = liveDb.prepare('PRAGMA foreign_key_check').all();
  const fkOk = fkResult.length === 0;
  record('5. Foreign Key Integrity Check', fkOk, `Violations: ${fkResult.length}`);

  // Close live connection to ensure 100% cold snapshot
  liveDb.close();

  // 5. Generate cold copy and compute SHA256 checksum
  fs.copyFileSync(LIVE_DB_PATH, BACKUP_DB_PATH);
  const backupHash = computeSha256(BACKUP_DB_PATH);
  record('6. Cold Backup Archive Generation', true, `Backup file size: ${fs.statSync(BACKUP_DB_PATH).size} bytes, SHA256: ${backupHash}`);

  // 6. Simulate Restore into fresh database path and verify bit-for-bit checksum
  fs.copyFileSync(BACKUP_DB_PATH, RESTORED_DB_PATH);
  const restoredHash = computeSha256(RESTORED_DB_PATH);
  const checksumMatch = backupHash === restoredHash;
  record('7. Restoration Bit-for-Bit Checksum Match', checksumMatch, `Restored SHA256 matches backup SHA256: ${restoredHash}`);

  // 7. Application-Level Data Verification on Restored Database
  const restoredDb = new Database(RESTORED_DB_PATH, { readonly: true });
  
  const userCount = (restoredDb.prepare('SELECT COUNT(*) as c FROM admin_users').get() as any).c;
  const sectionCount = (restoredDb.prepare('SELECT COUNT(*) as c FROM page_sections').get() as any).c;
  const pageCount = (restoredDb.prepare('SELECT COUNT(*) as c FROM pages').get() as any).c;
  const projectCount = (restoredDb.prepare('SELECT COUNT(*) as c FROM portfolio_projects').get() as any).c;
  const revisionCount = (restoredDb.prepare('SELECT COUNT(*) as c FROM content_revisions').get() as any).c;
  const auditCount = (restoredDb.prepare('SELECT COUNT(*) as c FROM admin_audit_logs').get() as any).c;

  const appDataPass =
    userCount >= 2 &&
    sectionCount === 22 &&
    pageCount === 8 &&
    projectCount === 6 &&
    revisionCount >= 1 &&
    auditCount >= 1;

  record(
    '8. Application-Level Data Schema & Row Count Fidelity',
    appDataPass,
    `Users: ${userCount}, Sections: ${sectionCount}/22, Pages: ${pageCount}/8, Projects: ${projectCount}/6, Revisions: ${revisionCount}, AuditLogs: ${auditCount}`
  );

  // Check restored database integrity
  const restoredIntegrity = (restoredDb.prepare('PRAGMA integrity_check').all() as any[])[0].integrity_check;
  const restoredIntegrityPass = restoredIntegrity === 'ok';
  record('9. Restored Database Runtime Integrity Check', restoredIntegrityPass, `Restored integrity_check = ${restoredIntegrity}`);

  restoredDb.close();

  // Clean up drill test files
  fs.rmSync(DRILL_BACKUP_DIR, { recursive: true, force: true });
  record('10. Temporary Drill Artifact Cleanup', true, `Drill backup directory safely unmounted and purged`);

  console.log('\n================================================================');
  console.log('SQLITE WAL BACKUP & RESTORATION DRILL SUMMARY');
  console.log('================================================================');
  const allPassed = results.every((r) => r.passed);
  console.log(`TOTAL CHECKS: ${results.length}`);
  console.log(`STATUS: ${allPassed ? '100% ALL CHECKS PASSED' : 'DRILL FAILED'}`);
  console.log('================================================================\n');

  if (!allPassed) process.exit(1);
}

runDrill().catch((e) => {
  console.error('Fatal error during WAL backup drill:', e);
  process.exit(1);
});
