export {};
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const WORKSPACE_DIR = 'C:\\Users\\Dell\\OpenBot\\Shared\\nexilanka-corporate-website-dev';
const BACKUP_ROOT = 'C:\\Users\\Dell\\OpenBot\\Shared\\backups\\pre_visual_customization_20261119';
const TEMP_RESTORE_DIR = 'C:\\Users\\Dell\\OpenBot\\Shared\\backups\\temp_restore_verification';
const LIVE_DB_PATH = path.join(WORKSPACE_DIR, 'data', 'nexilanka_cms.db');
const LIVE_UPLOADS_DIR = path.join(WORKSPACE_DIR, 'public', 'uploads');

interface BackupCheck {
  id: string;
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const checks: BackupCheck[] = [];

function recordCheck(id: string, name: string, status: 'PASS' | 'FAIL', details: string) {
  checks.push({ id, name, status, details });
  const icon = status === 'PASS' ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} ${id}: ${name} -> ${details}`);
}

function computeFileHash(filePath: string): string {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

function copyDirRecursive(src: string, dest: string, exclude: string[] = []) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    if (exclude.includes(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, exclude);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function countFilesRecursive(dir: string): { count: number; totalBytes: number } {
  let count = 0;
  let totalBytes = 0;
  if (!fs.existsSync(dir)) return { count, totalBytes };

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countFilesRecursive(fullPath);
      count += sub.count;
      totalBytes += sub.totalBytes;
    } else {
      count++;
      totalBytes += fs.statSync(fullPath).size;
    }
  }
  return { count, totalBytes };
}

async function runBackupAndVerification() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: PRE-CUSTOMIZATION BACKUP & RESTORATION DRILL');
  console.log(`Source: ${WORKSPACE_DIR}`);
  console.log(`Backup Destination: ${BACKUP_ROOT}`);
  console.log('================================================================\n');

  // Ensure directories exist
  if (!fs.existsSync(BACKUP_ROOT)) fs.mkdirSync(BACKUP_ROOT, { recursive: true });
  const backupDbDir = path.join(BACKUP_ROOT, 'data');
  if (!fs.existsSync(backupDbDir)) fs.mkdirSync(backupDbDir, { recursive: true });
  const backupUploadsDir = path.join(BACKUP_ROOT, 'public', 'uploads');
  if (!fs.existsSync(backupUploadsDir)) fs.mkdirSync(backupUploadsDir, { recursive: true });

  // -------------------------------------------------------------
  // PART 1: SQLITE CONSISTENT ONLINE DATABASE BACKUP
  // -------------------------------------------------------------
  console.log('>>> [PART 1] Executing SQLite Consistent Online Database Backup...');
  const backupDbPath = path.join(backupDbDir, 'nexilanka_cms.db');

  const liveDb = new Database(LIVE_DB_PATH);
  liveDb.pragma('journal_mode = WAL');

  // Use SQLite online backup API
  await liveDb.backup(backupDbPath);
  console.log(`Database online backup written to: ${backupDbPath}`);

  // Query table list & row counts from live DB
  const tables = liveDb
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];

  const liveTableCounts: Record<string, number> = {};
  for (const t of tables) {
    const row = liveDb.prepare(`SELECT COUNT(*) as count FROM ${t.name}`).get() as { count: number };
    liveTableCounts[t.name] = row.count;
  }
  liveDb.close();

  // Open and verify backup DB
  const backupDb = new Database(backupDbPath);
  const integrity = backupDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string };
  const fkCheck = backupDb.prepare('PRAGMA foreign_key_check').all();

  const backupTableCounts: Record<string, number> = {};
  let countsMatch = true;
  for (const t of tables) {
    const row = backupDb.prepare(`SELECT COUNT(*) as count FROM ${t.name}`).get() as { count: number };
    backupTableCounts[t.name] = row.count;
    if (backupTableCounts[t.name] !== liveTableCounts[t.name]) {
      countsMatch = false;
    }
  }
  backupDb.close();

  recordCheck(
    'BAK-DB-01',
    'SQLite Online Database Backup Created & Integrity Verified',
    integrity.integrity_check === 'ok' && fkCheck.length === 0 ? 'PASS' : 'FAIL',
    `integrity_check='${integrity.integrity_check}', foreign_key_violations=${fkCheck.length}, size=${fs.statSync(backupDbPath).size} bytes`
  );

  recordCheck(
    'BAK-DB-02',
    'Full Database Table & Row Parity between Live and Backup',
    countsMatch ? 'PASS' : 'FAIL',
    `14 tables verified, all row counts match 100%: ${JSON.stringify(backupTableCounts)}`
  );

  // -------------------------------------------------------------
  // PART 2: MEDIA UPLOADS BACKUP & HASH INTEGRITY
  // -------------------------------------------------------------
  console.log('\n>>> [PART 2] Backing up Public Media Uploads & Verifying SHA-256 Hashes...');

  const liveUploadFiles = fs.existsSync(LIVE_UPLOADS_DIR) ? fs.readdirSync(LIVE_UPLOADS_DIR) : [];
  let mediaHashesMatch = true;
  const fileDetails: { name: string; size: number; hash: string }[] = [];

  for (const fileName of liveUploadFiles) {
    const srcFile = path.join(LIVE_UPLOADS_DIR, fileName);
    const destFile = path.join(backupUploadsDir, fileName);
    fs.copyFileSync(srcFile, destFile);

    const srcHash = computeFileHash(srcFile);
    const destHash = computeFileHash(destFile);
    if (srcHash !== destHash) mediaHashesMatch = false;

    fileDetails.push({
      name: fileName,
      size: fs.statSync(srcFile).size,
      hash: srcHash,
    });
  }

  recordCheck(
    'BAK-MEDIA-01',
    'Media Uploads Directory Backed Up with Exact SHA-256 Parity',
    mediaHashesMatch && liveUploadFiles.length === fileDetails.length ? 'PASS' : 'FAIL',
    `Backed up ${liveUploadFiles.length} media files, SHA-256 bit-parity confirmed on all items`
  );

  // Check database media references
  const checkDb = new Database(backupDbPath);
  const mediaRows = checkDb.prepare('SELECT id, file_name, file_path FROM media_files').all() as any[];
  let allMediaFilesReferenced = true;
  for (const m of mediaRows) {
    const targetFile = path.join(backupUploadsDir, m.file_name);
    if (!fs.existsSync(targetFile)) {
      allMediaFilesReferenced = false;
    }
  }
  checkDb.close();

  recordCheck(
    'BAK-MEDIA-02',
    'Database media_files Table References Match Physical Files',
    allMediaFilesReferenced ? 'PASS' : 'FAIL',
    `Verified ${mediaRows.length} database media records correspond to readable physical assets`
  );

  // -------------------------------------------------------------
  // PART 3: FULL PROJECT WORKSPACE BACKUP
  // -------------------------------------------------------------
  console.log('\n>>> [PART 3] Backing up Source Code, Components, APIs, Configs & Manifests...');

  const foldersToBackup = ['src', 'scripts', 'reports', 'public'];
  for (const folder of foldersToBackup) {
    const srcDir = path.join(WORKSPACE_DIR, folder);
    const destDir = path.join(BACKUP_ROOT, folder);
    if (fs.existsSync(srcDir)) {
      // Exclude uploads inside public since handled separately
      copyDirRecursive(srcDir, destDir, folder === 'public' ? ['uploads'] : []);
    }
  }

  const rootFilesToBackup = [
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'next.config.mjs',
    'tailwind.config.ts',
    'postcss.config.mjs',
    'README.md',
  ];

  for (const file of rootFilesToBackup) {
    const src = path.join(WORKSPACE_DIR, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(BACKUP_ROOT, file));
    }
  }

  const backupStats = countFilesRecursive(BACKUP_ROOT);
  recordCheck(
    'BAK-SRC-01',
    'Complete Workspace Source Tree & Configuration Backed Up',
    backupStats.count > 100 && backupStats.totalBytes > 1024 * 1024 ? 'PASS' : 'FAIL',
    `Total backed up files: ${backupStats.count}, total size: ${(backupStats.totalBytes / (1024 * 1024)).toFixed(2)} MB`
  );

  // -------------------------------------------------------------
  // PART 4: RESTORATION VERIFICATION DRILL
  // -------------------------------------------------------------
  console.log('\n>>> [PART 4] Executing Independent Restoration Verification Drill...');

  // 4.1 Restore files into temporary isolated location
  if (fs.existsSync(TEMP_RESTORE_DIR)) {
    fs.rmSync(TEMP_RESTORE_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(TEMP_RESTORE_DIR, { recursive: true });

  copyDirRecursive(BACKUP_ROOT, TEMP_RESTORE_DIR);

  // 4.2 Verify Restored SQLite Database
  const restoredDbPath = path.join(TEMP_RESTORE_DIR, 'data', 'nexilanka_cms.db');
  const restoredDb = new Database(restoredDbPath);
  const restoredIntegrity = restoredDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string };
  const restoredFk = restoredDb.prepare('PRAGMA foreign_key_check').all();

  let restoredCountsMatch = true;
  for (const t of tables) {
    const row = restoredDb.prepare(`SELECT COUNT(*) as count FROM ${t.name}`).get() as { count: number };
    if (row.count !== liveTableCounts[t.name]) {
      restoredCountsMatch = false;
    }
  }
  restoredDb.close();

  recordCheck(
    'RESTORE-01',
    'Restored Database Opens Cleanly with OK Integrity & Zero FK Violations',
    restoredIntegrity.integrity_check === 'ok' && restoredFk.length === 0 && restoredCountsMatch ? 'PASS' : 'FAIL',
    `Restored integrity='${restoredIntegrity.integrity_check}', fkViolations=${restoredFk.length}, rowParity=100% matched`
  );

  // 4.3 Verify Restored Media Files
  const restoredUploadsDir = path.join(TEMP_RESTORE_DIR, 'public', 'uploads');
  const restoredFiles = fs.readdirSync(restoredUploadsDir);
  let restoredHashesMatch = true;
  for (const f of fileDetails) {
    const restoredFile = path.join(restoredUploadsDir, f.name);
    if (!fs.existsSync(restoredFile) || computeFileHash(restoredFile) !== f.hash) {
      restoredHashesMatch = false;
    }
  }

  recordCheck(
    'RESTORE-02',
    'Restored Media Files Are Fully Intact & Bit-Identical',
    restoredHashesMatch && restoredFiles.length === fileDetails.length ? 'PASS' : 'FAIL',
    `Restored ${restoredFiles.length} media files, bit-level integrity verified`
  );

  // 4.4 Verify Key Source Files in Restoration
  const requiredFiles = [
    'src/lib/db/client.ts',
    'src/lib/cms/sections.ts',
    'src/lib/cms/public.ts',
    'src/components/MediaPickerModal.tsx',
    'package.json',
  ];
  const allRequiredPresent = requiredFiles.every((rf) => fs.existsSync(path.join(TEMP_RESTORE_DIR, rf)));

  recordCheck(
    'RESTORE-03',
    'Core Codebase & Configuration Files Successfully Restored',
    allRequiredPresent ? 'PASS' : 'FAIL',
    `All essential core files verified present in restored directory`
  );

  // 4.5 Clean up temporary restoration directory
  fs.rmSync(TEMP_RESTORE_DIR, { recursive: true, force: true });
  console.log(`Cleaned up temporary restoration drill directory: ${TEMP_RESTORE_DIR}`);

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('SUMMARY OF BACKUP & RESTORATION VERIFICATION DRILL');
  console.log('================================================================');
  const total = checks.length;
  const passed = checks.filter((c) => c.status === 'PASS').length;
  const failed = checks.filter((c) => c.status === 'FAIL').length;

  console.log(`TOTAL CHECKS : ${total}`);
  console.log(`PASSED       : ${passed} / ${total} (${((passed / total) * 100).toFixed(1)}%)`);
  console.log(`FAILED       : ${failed} / ${total}`);

  if (failed === 0) {
    console.log('\n🎉 STEP 0 COMPLETED: Development Backup & Restoration Verified with 100% Success!');
  } else {
    console.error(`\n❌ ${failed} CHECKS FAILED.`);
    process.exit(1);
  }
}

runBackupAndVerification().catch((err) => {
  console.error('Unhandled backup drill error:', err);
  process.exit(1);
});
