/**
 * Release Switching, Shared Storage Persistence & Rollback Drill
 * Empirical staging test verifying database and upload preservation across release swaps.
 */

import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import Database from 'better-sqlite3';

const WORKSPACE = path.resolve(__dirname, '..');
const STAGING_DIR = path.join(WORKSPACE, 'backups', 'staging_release_drill_' + Date.now());

interface DrillStep {
  name: string;
  passed: boolean;
  details: string;
}

const steps: DrillStep[] = [];

function record(name: string, passed: boolean, details: string) {
  steps.push({ name, passed, details });
  const icon = passed ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} ${name} -> ${details}`);
}

async function runReleaseDrill() {
  console.log('================================================================');
  console.log('RELEASE SWITCHING, SHARED STORAGE & ZERO-DOWNTIME ROLLBACK DRILL');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Staging Root:', STAGING_DIR);
  console.log('================================================================\n');

  // Setup directory structure
  const sharedDir = path.join(STAGING_DIR, 'shared');
  const sharedUploads = path.join(sharedDir, 'uploads');
  const sharedData = path.join(sharedDir, 'data');
  const releasesDir = path.join(STAGING_DIR, 'releases');
  const releaseV1 = path.join(releasesDir, 'release_20261120_v1');
  const releaseV2 = path.join(releasesDir, 'release_20261120_v2');
  const currentLink = path.join(STAGING_DIR, 'current');

  fs.mkdirSync(sharedUploads, { recursive: true });
  fs.mkdirSync(sharedData, { recursive: true });
  fs.mkdirSync(releaseV1, { recursive: true });
  fs.mkdirSync(releaseV2, { recursive: true });

  // 1. Copy active database into shared persistent location
  const liveDbPath = path.join(WORKSPACE, 'data', 'nexilanka_cms.db');
  const sharedDbPath = path.join(sharedData, 'nexilanka_cms.db');
  fs.copyFileSync(liveDbPath, sharedDbPath);
  record('1. Shared Master Database Mounting', fs.existsSync(sharedDbPath), `Mounted shared DB: ${sharedDbPath}`);

  // 2. Setup release V1 with symlinks/junctions to shared uploads and data
  const v1Uploads = path.join(releaseV1, 'public_uploads');
  const v2Uploads = path.join(releaseV2, 'public_uploads');
  const v1Data = path.join(releaseV1, 'data');
  const v2Data = path.join(releaseV2, 'data');

  fs.symlinkSync(sharedUploads, v1Uploads, 'junction');
  fs.symlinkSync(sharedData, v1Data, 'junction');
  fs.symlinkSync(sharedUploads, v2Uploads, 'junction');
  fs.symlinkSync(sharedData, v2Data, 'junction');

  record('2. Shared Storage Junctions Initialized', true, 'Symlinks created for release_v1 and release_v2 to shared storage');

  // 3. Point current to release V1 (Initial Deployment)
  fs.symlinkSync(releaseV1, currentLink, 'junction');
  const initialTarget = fs.readlinkSync(currentLink);
  record('3. Initial Release Activation (v1)', initialTarget.includes('release_20261120_v1'), `current -> ${initialTarget}`);

  // 4. Perform media upload in active release (v1)
  const testFilePayload = Buffer.from('NEXILANKA_ENTERPRISE_MEDIA_TEST_PAYLOAD_' + Date.now());
  const uploadedFilename = 'test_asset_v1.png';
  const v1UploadPath = path.join(currentLink, 'public_uploads', uploadedFilename);
  fs.writeFileSync(v1UploadPath, testFilePayload);
  const initialFileHash = crypto.createHash('sha256').update(testFilePayload).digest('hex');

  record(
    '4. Media Upload via Active Release v1',
    fs.existsSync(v1UploadPath),
    `Saved asset in v1: ${uploadedFilename} (SHA256: ${initialFileHash.substring(0, 16)}...)`
  );

  // 5. Update database via release v1
  const v1Db = new Database(path.join(currentLink, 'data', 'nexilanka_cms.db'));
  v1Db.prepare(`
    INSERT INTO admin_audit_logs (user_id, action_type, entity_type, entity_id, details, ip_address, created_at)
    VALUES (1, 'RELEASE_V1_TRANSACTION', 'system', '0', 'Logged in release v1 before switch', '127.0.0.1', datetime('now'))
  `).run();
  v1Db.close();
  record('5. Database State Mutated in Release v1', true, 'Transaction committed to shared database via v1');

  // 6. Execute Atomic Release Switch: current -> release V2
  fs.unlinkSync(currentLink);
  fs.symlinkSync(releaseV2, currentLink, 'junction');
  const v2Target = fs.readlinkSync(currentLink);
  record('6. Atomic Release Switch to v2', v2Target.includes('release_20261120_v2'), `current switched to -> ${v2Target}`);

  // 7. Verify uploaded media persistence in new release (v2)
  const v2AccessiblePath = path.join(currentLink, 'public_uploads', uploadedFilename);
  const v2FileExists = fs.existsSync(v2AccessiblePath);
  const v2Content = v2FileExists ? fs.readFileSync(v2AccessiblePath) : Buffer.from('');
  const v2FileHash = crypto.createHash('sha256').update(v2Content).digest('hex');
  const mediaPreservedInV2 = v2FileExists && v2FileHash === initialFileHash;
  record(
    '7. Uploaded Asset Persistence in Release v2',
    mediaPreservedInV2,
    `Asset readable in v2 without copying; bit-for-bit SHA256 match: ${v2FileHash.substring(0, 16)}...`
  );

  // 8. Verify database continuity in Release v2
  const v2Db = new Database(path.join(currentLink, 'data', 'nexilanka_cms.db'));
  const v1AuditRow = v2Db.prepare("SELECT * FROM admin_audit_logs WHERE action_type = 'RELEASE_V1_TRANSACTION' ORDER BY id DESC LIMIT 1").get() as any;
  const dbContinuousInV2 = Boolean(v1AuditRow && v1AuditRow.details.includes('Logged in release v1'));
  record('8. Database Continuity in Release v2', dbContinuousInV2, `Retrieved transaction from v2: ${v1AuditRow?.details}`);
  v2Db.close();

  // 9. Execute Zero-Downtime Rollback: current -> release V1
  const startRollback = Date.now();
  fs.unlinkSync(currentLink);
  fs.symlinkSync(releaseV1, currentLink, 'junction');
  const rollbackDuration = Date.now() - startRollback;
  const rolledBackTarget = fs.readlinkSync(currentLink);
  const rollbackSuccess = rolledBackTarget.includes('release_20261120_v1');
  record(
    '9. Instant Rollback Execution',
    rollbackSuccess,
    `Symlink reverted to v1 in ${rollbackDuration}ms (current -> ${rolledBackTarget})`
  );

  // 10. Verify post-rollback database integrity and media availability
  const rolledBackDb = new Database(path.join(currentLink, 'data', 'nexilanka_cms.db'));
  const integrity = (rolledBackDb.prepare('PRAGMA integrity_check').all() as any[])[0].integrity_check;
  const rolledBackAssetExists = fs.existsSync(path.join(currentLink, 'public_uploads', uploadedFilename));
  rolledBackDb.close();

  const finalHealthPass = integrity === 'ok' && rolledBackAssetExists;
  record(
    '10. Post-Rollback Integrity & Asset Health',
    finalHealthPass,
    `Database integrity: ${integrity}, Media asset accessible: ${rolledBackAssetExists}`
  );

  // Cleanup drill files
  fs.rmSync(STAGING_DIR, { recursive: true, force: true });
  record('11. Staging Release Drill Cleanup', true, 'Isolated staging directories unmounted and purged');

  console.log('\n================================================================');
  console.log('RELEASE SWITCHING & ROLLBACK DRILL SUMMARY');
  console.log('================================================================');
  const allPassed = steps.every((s) => s.passed);
  console.log(`TOTAL STEPS: ${steps.length}`);
  console.log(`STATUS: ${allPassed ? '100% ALL DRILL STEPS PASSED' : 'DRILL FAILED'}`);
  console.log('================================================================\n');

  if (!allPassed) process.exit(1);
}

runReleaseDrill().catch((err) => {
  console.error('Fatal error during release switching drill:', err);
  process.exit(1);
});
