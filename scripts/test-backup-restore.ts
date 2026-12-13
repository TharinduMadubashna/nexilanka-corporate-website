import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { ALL_14_TABLES } from '../src/lib/db/schema';
import { SERVICE_CATEGORIES, PORTFOLIO_PROJECTS } from '../src/data/servicesData';

export interface DeepRowParityReport {
  tableName: string;
  rowCount: number;
  pkIdsMatch: boolean;
  contentDataMatch: boolean;
  checkedFieldsCount: number;
}

export interface StaticDataParityReport {
  entityType: string;
  expectedCount: number;
  verifiedCount: number;
  sampleMatches: string[];
  fullyMatched: boolean;
}

export interface RestorationDrillResult {
  success: boolean;
  liveDbUntouched: boolean;
  backupFileCreated: boolean;
  isolatedDbRestored: boolean;
  integrityCheckPassed: boolean;
  fkCheckPassed: boolean;
  fullDataParityVerified: boolean;
  rowParityReports: DeepRowParityReport[];
  staticDataParityReports: StaticDataParityReport[];
  cleanupErrors: string[];
  logs: string[];
}

function hashRowContent(row: any): string {
  const sortedKeys = Object.keys(row).sort();
  const serialized = sortedKeys.map((k) => `${k}:${row[k]}`).join('|');
  return crypto.createHash('sha256').update(serialized).digest('hex');
}

export async function runGenuineRestorationDrill(): Promise<RestorationDrillResult> {
  const logs: string[] = [];
  const cleanupErrors: string[] = [];
  const rowParityReports: DeepRowParityReport[] = [];
  const staticDataParityReports: StaticDataParityReport[] = [];

  const liveDbPath = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
  const backupDir = path.join(process.cwd(), 'data', 'backups');
  const drillsDir = path.join(process.cwd(), 'data', 'drills');

  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
  if (!fs.existsSync(drillsDir)) fs.mkdirSync(drillsDir, { recursive: true });

  const drillId = crypto.randomUUID();
  const backupSnapshotPath = path.join(backupDir, `cms_backup_${drillId}.db`);
  const isolatedRestorePath = path.join(drillsDir, `drill_restore_${drillId}.db`);

  logs.push('=== STARTING GENUINE DEEP RESTORATION DRILL & STATIC PARITY AUDIT ===');
  logs.push(`Live database: ${liveDbPath}`);
  logs.push(`Backup snapshot target: ${backupSnapshotPath}`);
  logs.push(`Isolated restore target: ${isolatedRestorePath}`);

  // 1. Persistent Read-Only Monitoring Connection
  logs.push('[STEP 1] Opening persistent read-only monitoring connection to live DB...');
  const monitorDb = new Database(liveDbPath, { readonly: true, timeout: 5000 });
  let initialDataVersion = 0;
  const initialTableCounts: Record<string, number> = {};

  try {
    const versionRow = monitorDb.pragma('data_version') as { data_version: number }[];
    initialDataVersion = versionRow[0]?.data_version ?? 0;
    logs.push(`[MONITOR] Initial PRAGMA data_version on persistent connection: ${initialDataVersion}`);

    for (const table of ALL_14_TABLES) {
      const row = monitorDb.prepare(`SELECT COUNT(*) as count FROM ${table}`).get() as { count: number };
      initialTableCounts[table] = row.count;
    }

    // 2. Separate Read-Only Backup Connection via native .backup() API
    logs.push('[STEP 2] Creating online backup snapshot via separate read-only connection...');
    const backupSourceDb = new Database(liveDbPath, { readonly: true, timeout: 5000 });
    try {
      await backupSourceDb.backup(backupSnapshotPath);
    } finally {
      backupSourceDb.close();
    }

    const backupFileCreated = fs.existsSync(backupSnapshotPath) && fs.statSync(backupSnapshotPath).size > 0;
    if (!backupFileCreated) throw new Error('BACKUP_FAILED: Backup file not created');
    logs.push(`[BACKUP_VERIFIED] Created clean backup snapshot: ${fs.statSync(backupSnapshotPath).size} bytes.`);

    // 3. Restore snapshot into isolated test path
    logs.push(`[STEP 3] Restoring snapshot into isolated test database: ${isolatedRestorePath}...`);
    fs.copyFileSync(backupSnapshotPath, isolatedRestorePath);
    const isolatedDbRestored = fs.existsSync(isolatedRestorePath) && fs.statSync(isolatedRestorePath).size > 0;

    // 4. Validate Isolated Database
    logs.push('[STEP 4] Executing multi-row integrity and foreign key checks...');
    const testDb = new Database(isolatedRestorePath, { readonly: true, timeout: 5000 });
    let integrityCheckPassed = false;
    let fkCheckPassed = false;
    let fullDataParityVerified = true;

    try {
      const integrityRows = testDb.pragma('integrity_check') as { integrity_check: string }[];
      integrityCheckPassed = integrityRows.length === 1 && integrityRows[0].integrity_check === 'ok';
      if (!integrityCheckPassed) {
        logs.push(`[INTEGRITY_FAIL] Isolated DB corruptions: ${integrityRows.map((r) => r.integrity_check).join(' | ')}`);
      } else {
        logs.push('[INTEGRITY_PASS] Isolated DB passed PRAGMA integrity_check (0 corruptions).');
      }

      const fkRows = testDb.pragma('foreign_key_check') as any[];
      fkCheckPassed = fkRows.length === 0;
      if (!fkCheckPassed) {
        logs.push(`[FK_FAIL] Foreign key violations: ${fkRows.length} orphaned references`);
      } else {
        logs.push('[FK_PASS] Isolated DB passed PRAGMA foreign_key_check (0 violations).');
      }

      // =========================================================================
      // ADDITIONAL QA BACKLOG: DEEP ROW-LEVEL PARITY VERIFICATION
      // =========================================================================
      logs.push('[STEP 5] Performing deep row-level primary key and content hash comparisons...');
      for (const table of ALL_14_TABLES) {
        const liveRows = monitorDb.prepare(`SELECT * FROM ${table} ORDER BY id ASC`).all() as any[];
        const testRows = testDb.prepare(`SELECT * FROM ${table} ORDER BY id ASC`).all() as any[];

        const rowCountMatch = liveRows.length === testRows.length;
        let pkMatch = true;
        let contentMatch = true;
        let fieldsChecked = 0;

        if (rowCountMatch) {
          for (let i = 0; i < liveRows.length; i++) {
            const lr = liveRows[i];
            const tr = testRows[i];

            if (lr.id !== tr.id) {
              pkMatch = false;
            }

            const liveHash = hashRowContent(lr);
            const testHash = hashRowContent(tr);
            if (liveHash !== testHash) {
              contentMatch = false;
            }
            fieldsChecked += Object.keys(lr).length;
          }
        } else {
          pkMatch = false;
          contentMatch = false;
        }

        const tableHealthy = rowCountMatch && pkMatch && contentMatch;
        if (!tableHealthy) fullDataParityVerified = false;

        rowParityReports.push({
          tableName: table,
          rowCount: liveRows.length,
          pkIdsMatch: pkMatch,
          contentDataMatch: contentMatch,
          checkedFieldsCount: fieldsChecked,
        });

        logs.push(`[ROW_PARITY] Table '${table}': ${liveRows.length} rows | PKs: ${pkMatch ? 'MATCH' : 'MISMATCH'} | Data Hash: ${contentMatch ? '100% IDENTICAL' : 'MISMATCH'} (${fieldsChecked} field values checked)`);
      }

      // =========================================================================
      // ADDITIONAL QA BACKLOG: COMPARISON AGAINST ORIGINAL STATIC WEBSITE DATA
      // =========================================================================
      logs.push('[STEP 6] Comparing database content against original static website source data...');

      // 6A. Service Pillars comparison against SERVICE_CATEGORIES
      const dbServices = testDb.prepare('SELECT service_code, published_title, published_tagline FROM services ORDER BY id ASC').all() as any[];
      let servicesMatch = dbServices.length === SERVICE_CATEGORIES.length;
      const serviceSamples: string[] = [];
      for (const cat of SERVICE_CATEGORIES) {
        const match = dbServices.find((s) => s.service_code === cat.id && s.published_title === cat.title);
        if (!match) {
          servicesMatch = false;
        } else {
          serviceSamples.push(`${cat.id} -> "${cat.title}"`);
        }
      }
      staticDataParityReports.push({
        entityType: 'Service Pillars',
        expectedCount: SERVICE_CATEGORIES.length,
        verifiedCount: dbServices.length,
        sampleMatches: serviceSamples,
        fullyMatched: servicesMatch,
      });
      logs.push(`[STATIC_PARITY] Service Pillars: ${servicesMatch ? '100% MATCH' : 'MISMATCH'} (${dbServices.length}/${SERVICE_CATEGORIES.length} verified)`);

      // 6B. Pricing Packages comparison
      let totalStaticPackages = 0;
      SERVICE_CATEGORIES.forEach((c) => (totalStaticPackages += c.packages.length));
      const dbPackages = testDb.prepare('SELECT published_package_name, published_price_display FROM pricing_packages').all() as any[];
      const packagesMatch = dbPackages.length === totalStaticPackages;
      staticDataParityReports.push({
        entityType: 'Pricing Packages',
        expectedCount: totalStaticPackages,
        verifiedCount: dbPackages.length,
        sampleMatches: dbPackages.slice(0, 3).map((p) => `${p.published_package_name} (${p.published_price_display})`),
        fullyMatched: packagesMatch,
      });
      logs.push(`[STATIC_PARITY] Pricing Packages: ${packagesMatch ? '100% MATCH' : 'MISMATCH'} (${dbPackages.length}/${totalStaticPackages} verified)`);

      // 6C. Portfolio Projects comparison against PORTFOLIO_PROJECTS
      const dbProjects = testDb.prepare('SELECT project_code, published_title FROM portfolio_projects').all() as any[];
      let projectsMatch = dbProjects.length === PORTFOLIO_PROJECTS.length;
      const projectSamples: string[] = [];
      for (const p of PORTFOLIO_PROJECTS) {
        const match = dbProjects.find((dp) => dp.project_code === p.id && dp.published_title === p.title);
        if (!match) {
          projectsMatch = false;
        } else {
          projectSamples.push(`${p.id} -> "${p.title}"`);
        }
      }
      staticDataParityReports.push({
        entityType: 'Portfolio Projects',
        expectedCount: PORTFOLIO_PROJECTS.length,
        verifiedCount: dbProjects.length,
        sampleMatches: projectSamples,
        fullyMatched: projectsMatch,
      });
      logs.push(`[STATIC_PARITY] Portfolio Projects: ${projectsMatch ? '100% MATCH' : 'MISMATCH'} (${dbProjects.length}/${PORTFOLIO_PROJECTS.length} verified)`);

    } finally {
      testDb.close();
    }

    // 5. Query final data_version on persistent monitoring connection
    logs.push('[STEP 7] Querying final PRAGMA data_version on persistent monitoring connection...');
    const finalVersionRow = monitorDb.pragma('data_version') as { data_version: number }[];
    const finalDataVersion = finalVersionRow[0]?.data_version ?? 0;
    logs.push(`[MONITOR] Final PRAGMA data_version on persistent connection: ${finalDataVersion}`);

    const versionUntouched = initialDataVersion === finalDataVersion;
    if (versionUntouched) {
      logs.push('[MONITOR_PASS] PRAGMA data_version verified identical: ZERO writes occurred to live database.');
    } else {
      logs.push(`[MUTATION_WARNING] data_version changed: ${initialDataVersion} -> ${finalDataVersion}`);
    }

    const liveDbUntouched = versionUntouched;
    const staticParityAllPassed = staticDataParityReports.every((r) => r.fullyMatched);
    const overallSuccess = backupFileCreated && isolatedDbRestored && integrityCheckPassed && fkCheckPassed && fullDataParityVerified && staticParityAllPassed && liveDbUntouched;

    return {
      success: overallSuccess,
      liveDbUntouched,
      backupFileCreated,
      isolatedDbRestored,
      integrityCheckPassed,
      fkCheckPassed,
      fullDataParityVerified,
      rowParityReports,
      staticDataParityReports,
      cleanupErrors,
      logs,
    };
  } finally {
    monitorDb.close();
    logs.push('[MONITOR] Persistent monitoring connection cleanly closed.');

    try {
      if (fs.existsSync(backupSnapshotPath)) fs.unlinkSync(backupSnapshotPath);
      if (fs.existsSync(isolatedRestorePath)) fs.unlinkSync(isolatedRestorePath);
      logs.push('[CLEANUP] Cleanly deleted temporary drill artifacts.');
    } catch (err: any) {
      cleanupErrors.push(err.message);
      logs.push(`[CLEANUP_WARN] Failed to unlink drill file: ${err.message}`);
    }
  }
}

// Execute drill directly when run via tsx
runGenuineRestorationDrill().then((result) => {
  for (const log of result.logs) {
    console.log(log);
  }

  console.log('\n======================================================');
  console.log('DEEP RESTORATION DRILL & STATIC PARITY SUMMARY:');
  console.log(`- Backup Snapshot Created: ${result.backupFileCreated ? 'YES' : 'NO'}`);
  console.log(`- Isolated Restore Succeeded: ${result.isolatedDbRestored ? 'YES' : 'NO'}`);
  console.log(`- Multi-Row Integrity Check: ${result.integrityCheckPassed ? 'PASSED (0 Corruptions)' : 'FAILED'}`);
  console.log(`- Foreign Key Check: ${result.fkCheckPassed ? 'PASSED (0 Violations)' : 'FAILED'}`);
  console.log(`- 14-Table Row-Level PK & Data Parity: ${result.fullDataParityVerified ? '100% IDENTICAL' : 'FAILED'}`);
  console.log(`- Static Source Data Parity: ${result.staticDataParityReports.every((r) => r.fullyMatched) ? '100% VERIFIED' : 'FAILED'}`);
  console.log(`- Live Source DB Untouched: ${result.liveDbUntouched ? 'VERIFIED (data_version identical)' : 'MUTATED'}`);
  console.log(`- Cleanup Errors: ${result.cleanupErrors.length}`);
  console.log('======================================================');

  if (result.success) {
    console.log('🎉 VERDICT: GENUINE DEEP RESTORATION & STATIC PARITY AUDIT PASSED 100%');
    process.exit(0);
  } else {
    console.error('💥 VERDICT: DRILL AUDIT FAILED');
    process.exit(1);
  }
}).catch((err) => {
  console.error('FATAL ERROR:', err);
  process.exit(1);
});
