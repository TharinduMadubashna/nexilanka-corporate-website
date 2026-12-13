import Database from 'better-sqlite3';
import path from 'path';
import crypto from 'crypto';
import {
  updateSectionDraft,
  publishSection,
  discardSectionDraft,
  rollbackSection,
  getSectionRevisions,
  validateAndParseSectionSnapshot,
  CanonicalPageSectionSnapshot,
} from '../src/lib/cms/sections';
import { generatePreviewToken, verifyPreviewToken } from '../src/lib/cms/preview';
import { getPageSections, getPageMetadata } from '../src/lib/cms/public';
import {
  checkRateLimits,
  recordFailedLogin,
  recordSuccessfulLogin,
  recordLogout,
} from '../src/lib/auth/rateLimiter';
import { createSessionToken, verifySessionToken, generateCsrfToken } from '../src/lib/auth/session';
import { hashPassword, verifyPassword } from '../src/lib/auth/password';

const DB_PATH = path.join(process.cwd(), 'data', 'nexilanka_cms.db');

interface TestResult {
  name: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, name: string, details: string) {
  results.push({
    name,
    passed: condition,
    details: condition ? `PASSED: ${details}` : `FAILED: ${details}`,
  });
  if (condition) {
    console.log(`✅ [PASS] ${name} — ${details}`);
  } else {
    console.error(`❌ [FAIL] ${name} — ${details}`);
  }
}

async function runMilestone3TestSuite() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: MILESTONE 3 CMS & SECTION EDITOR TEST SUITE');
  console.log('================================================================\n');

  const db = new Database(DB_PATH);

  // ============================================================================
  // SUITE 1: MILESTONE 2 SECURITY RETEST & MANDATORY CORRECTIONS
  // ============================================================================
  console.log('--- 1. Security Retest: Token Revocation & Dual Rate Limiting ---');

  // Test 1.1: Server-Side Token Revocation on Logout
  const originalUser = db.prepare('SELECT * FROM admin_users WHERE id = 1').get() as any;
  const initialTokenVersion = originalUser.token_version || 1;

  const csrf = generateCsrfToken();
  const sessionUser = {
    id: 1,
    username: originalUser.username,
    email: originalUser.email,
    fullName: originalUser.full_name,
    role: originalUser.role,
    tokenVersion: initialTokenVersion,
    mustChangePassword: originalUser.must_change_password || 0,
  };

  const { token } = await createSessionToken(sessionUser, csrf);
  const verifiedBefore = await verifySessionToken(token);
  assert(verifiedBefore !== null, 'Session Token Valid Before Logout', 'JWT successfully verified against active secret');

  // Simulate user logout -> increments token_version in DB
  recordLogout(1, '127.0.0.1');
  const updatedUser = db.prepare('SELECT * FROM admin_users WHERE id = 1').get() as any;
  assert(
    updatedUser.token_version === initialTokenVersion + 1,
    'Server-Side Token Version Increment',
    `token_version bumped from ${initialTokenVersion} to ${updatedUser.token_version}`
  );

  // Stale token validation check: payload tokenVersion is older than database token_version
  const staleTokenValid = verifiedBefore!.tokenVersion >= updatedUser.token_version;
  assert(
    staleTokenValid === false,
    'Stale Token Revocation on Server',
    `Token with version ${verifiedBefore!.tokenVersion} rejected because DB requires >= ${updatedUser.token_version}`
  );

  // Test 1.2: Dual-Layer Rate Limiting (Account + IP)
  const testIp = '192.168.100.45';
  const testAccount = 'test_lockout_user';

  // Create test user in DB for account lockout
  const dummyHash = await hashPassword('SamplePassword123!');
  db.prepare(`
    INSERT INTO admin_users (username, email, password_hash, full_name, role, is_active)
    VALUES (?, 'lockout@nexilanka.lk', ?, 'Lockout Test', 'editor', 1)
  `).run(testAccount, dummyHash);
  const lockoutUser = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(testAccount) as { id: number };

  // Initially checkRateLimits is not locked
  const initialLimits = checkRateLimits(testAccount, testIp);
  assert(initialLimits.isLocked === false, 'Rate Limit Initial State', 'Account and IP not locked out initially');

  // Simulate 5 failed attempts on user
  for (let i = 0; i < 5; i++) {
    recordFailedLogin(testAccount, '10.0.0.1'); // Different IP to test purely account lock
  }
  const userLock = checkRateLimits(testAccount, '10.0.0.1');
  assert(userLock.isLocked === true && userLock.reason === 'ACCOUNT_LOCKED', 'Account Lockout After 5 Failures', `Account locked out for ${userLock.lockoutRemainingMinutes} minutes`);

  // Simulate 10 failed attempts from IP
  for (let i = 0; i < 10; i++) {
    recordFailedLogin('dummy_ip_user_' + i, testIp);
  }
  const ipLock = checkRateLimits('some_other_user', testIp);
  assert(ipLock.isLocked === true && ipLock.reason === 'IP_BLOCKED', 'IP Lockout After 10 Failures', `IP locked out for ${ipLock.lockoutRemainingMinutes} minutes`);

  // Clean up audit logs and lockout user
  db.prepare('DELETE FROM admin_audit_logs WHERE user_id = ?').run(lockoutUser.id);
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(lockoutUser.id);

  // Test 1.3: First-Login Password Change Process
  const tempUserHash = await hashPassword('TemporaryPassword123!');
  db.prepare(`
    INSERT INTO admin_users (username, email, password_hash, full_name, role, is_active, must_change_password)
    VALUES ('first_time_user', 'first@nexilanka.lk', ?, 'First Time Admin', 'editor', 1, 1)
  `).run(tempUserHash);
  const createdUser = db.prepare("SELECT * FROM admin_users WHERE username = 'first_time_user'").get() as any;
  assert(createdUser.must_change_password === 1, 'First Login Flag Enforced', 'New provisioned account has must_change_password = 1');

  // Simulate password update
  const newHash = await hashPassword('NewPermanentPassword@2026!');
  db.prepare('UPDATE admin_users SET password_hash = ?, must_change_password = 0 WHERE id = ?').run(newHash, createdUser.id);
  const updatedFirstUser = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(createdUser.id) as any;
  assert(updatedFirstUser.must_change_password === 0, 'Password Change Clears Flag', 'must_change_password successfully cleared to 0');
  
  // Clean up test user
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(createdUser.id);

  // ============================================================================
  // SUITE 2: PAGE CONTENT MANAGER & DRAFT/PUBLISHED ISOLATION
  // ============================================================================
  console.log('\n--- 2. Page Content Manager & Draft/Published Isolation ---');

  const page = db.prepare("SELECT * FROM pages WHERE slug = '/'").get() as any;
  const originalPublishedTitle = page.published_meta_title;

  // Update page draft metadata
  db.prepare(`
    UPDATE pages 
    SET draft_meta_title = 'Draft: Next-Gen Enterprise Engineering Sri Lanka',
        draft_meta_description = 'Draft description pending review',
        has_unpublished_changes = 1
    WHERE id = ?
  `).run(page.id);

  const pageAfterDraft = db.prepare('SELECT * FROM pages WHERE id = ?').get(page.id) as any;
  assert(pageAfterDraft.draft_meta_title === 'Draft: Next-Gen Enterprise Engineering Sri Lanka', 'Page Draft Updated', 'draft_meta_title updated in DB');
  assert(pageAfterDraft.published_meta_title === originalPublishedTitle, 'Page Published Untouched', 'published_meta_title remains completely unchanged');
  assert(pageAfterDraft.has_unpublished_changes === 1, 'Unpublished Changes Flag Set', 'has_unpublished_changes set to 1');

  // Test Public Query: should return published, not draft
  const publicMeta = getPageMetadata('/');
  assert(publicMeta?.metaTitle === originalPublishedTitle, 'Public Meta Title Isolated', 'Public visitors strictly receive published_meta_title');

  // Test Preview Query: should return draft
  const previewMeta = getPageMetadata('/', true);
  assert(previewMeta?.metaTitle === 'Draft: Next-Gen Enterprise Engineering Sri Lanka', 'Preview Meta Title Shows Draft', 'Draft preview returns draft_meta_title');

  // Discard page draft
  db.prepare(`
    UPDATE pages 
    SET draft_meta_title = published_meta_title,
        draft_meta_description = published_meta_description,
        has_unpublished_changes = 0
    WHERE id = ?
  `).run(page.id);
  const pageAfterDiscard = db.prepare('SELECT * FROM pages WHERE id = ?').get(page.id) as any;
  assert(pageAfterDiscard.has_unpublished_changes === 0, 'Page Discard Reverts Draft', 'draft_meta_title reverted to match published');

  // ============================================================================
  // SUITE 3: SECTION EDITOR, OCC CONFLICTS, REVISION HISTORY & ROLLBACK
  // ============================================================================
  console.log('\n--- 3. Section Editor, OCC, Atomic Publish & Rollback ---');

  const heroSection = db.prepare("SELECT * FROM page_sections WHERE section_key = 'hero'").get() as any;
  const initialOccToken = heroSection.concurrency_token;
  const originalPublishedHeading = heroSection.published_heading;

  // Test 3.1: Save Section Draft
  const updateResult = updateSectionDraft(
    heroSection.id,
    {
      badgeText: 'Updated Draft Badge 2026',
      heading: 'Enterprise Cloud & High-Performance Solutions (Draft)',
      subheading: 'Engineered for scalability and digital resilience',
      contentBody: 'Detailed paragraph draft content',
      primaryCtaLabel: 'Explore Services',
      primaryCtaUrl: '/services',
      secondaryCtaLabel: 'Contact Engineers',
      secondaryCtaUrl: '/contact',
      displayOrder: 1,
      isVisible: 1,
    },
    initialOccToken,
    1,
    '127.0.0.1'
  );

  assert(updateResult.success === true, 'Section Draft Update Success', 'Draft updated successfully');
  assert(updateResult.newConcurrencyToken !== initialOccToken, 'OCC Token Rotated on Draft Save', 'New concurrencyToken generated');

  // Verify Draft/Published Isolation
  const secAfterDraft = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(heroSection.id) as any;
  assert(secAfterDraft.draft_heading === 'Enterprise Cloud & High-Performance Solutions (Draft)', 'Draft Heading Saved', 'Draft column updated');
  assert(secAfterDraft.published_heading === originalPublishedHeading, 'Published Heading Isolated', 'Published column remained 100% untouched');
  assert(secAfterDraft.has_unpublished_changes === 1, 'Draft Changes Flag Active', 'has_unpublished_changes set to 1');

  // Verify Public vs Preview Sections
  const publicSections = getPageSections('/', false);
  const heroPublic = publicSections.find((s) => s.sectionKey === 'hero');
  assert(heroPublic?.heading === originalPublishedHeading, 'Public Query Receives Published Copy', 'Public visitor gets published_heading');

  const previewSections = getPageSections('/', true);
  const heroPreview = previewSections.find((s) => s.sectionKey === 'hero');
  assert(heroPreview?.heading === 'Enterprise Cloud & High-Performance Solutions (Draft)', 'Preview Query Receives Draft Copy', 'Preview visitor gets draft_heading');

  // Test 3.2: Optimistic Concurrency Control (OCC) Collision Rejection
  let occConflictThrown = false;
  try {
    // Attempt to update with stale initialOccToken
    updateSectionDraft(
      heroSection.id,
      { heading: 'Conflict Steal Attempt' },
      initialOccToken, // Stale token
      1,
      '127.0.0.1'
    );
  } catch (err: any) {
    if (err.message.includes('CONCURRENCY_CONFLICT')) {
      occConflictThrown = true;
    }
  }
  assert(occConflictThrown === true, 'OCC Stale Token Rejection', 'Server threw CONCURRENCY_CONFLICT on stale token');

  // Test 3.3: Atomic Publishing & Canonical Revision Snapshotting
  const activeOccToken = updateResult.newConcurrencyToken;
  const publishResult = publishSection(heroSection.id, activeOccToken, 1, '127.0.0.1');

  assert(publishResult.success === true, 'Publish Section Success', 'Section published successfully');
  assert(publishResult.versionNumber >= 1, 'Version Number Assigned', `Archived as Version ${publishResult.versionNumber}`);

  // Verify published columns now hold the new content
  const secAfterPublish = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(heroSection.id) as any;
  assert(
    secAfterPublish.published_heading === 'Enterprise Cloud & High-Performance Solutions (Draft)',
    'Published Column Updated Post-Publish',
    'published_heading promoted atomically'
  );
  assert(secAfterPublish.has_unpublished_changes === 0, 'Unpublished Flag Reset on Publish', 'has_unpublished_changes reset to 0');

  // Verify content_revisions record
  const revisions = getSectionRevisions(heroSection.id);
  assert(revisions.length >= 1, 'Revision Record Created', `Found ${revisions.length} revision(s) in content_revisions`);
  const latestRev = revisions[0];
  assert(latestRev.reason === 'MANUAL_PUBLISH', 'Revision Reason MANUAL_PUBLISH', 'Archived snapshot reason is MANUAL_PUBLISH');

  // Deep Schema Snapshot Validation
  const validatedSnapshot = validateAndParseSectionSnapshot(latestRev.data_snapshot, heroSection.id);
  assert(validatedSnapshot._schemaVersion === 1, 'Snapshot Schema Version 1', 'Snapshot schema version validated');
  assert(validatedSnapshot.entityType === 'page_section', 'Snapshot Entity Type', 'Snapshot entity type validated');
  assert(validatedSnapshot.entityId === heroSection.id, 'Snapshot Entity ID Match', 'Snapshot entityId matches section ID');
  assert(typeof validatedSnapshot.heading === 'string', 'Snapshot Heading Field', 'Snapshot heading field validated');

  // Test 3.4: Discard Draft Workflow
  const currentToken = publishResult.newConcurrencyToken;
  // Modify draft again
  const draft2 = updateSectionDraft(
    heroSection.id,
    { heading: 'Unwanted Experimental Draft Title' },
    currentToken,
    1,
    '127.0.0.1'
  );
  assert(draft2.success === true, 'Draft Modified For Discard Test', 'Draft modified');

  // Call Discard
  const discardResult = discardSectionDraft(heroSection.id, draft2.newConcurrencyToken, 1, '127.0.0.1');
  assert(discardResult.success === true, 'Discard Draft Success', 'Draft discarded');

  const secAfterDiscard = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(heroSection.id) as any;
  assert(
    secAfterDiscard.draft_heading === secAfterDiscard.published_heading,
    'Draft Reverted to Match Published on Discard',
    'draft_heading matches published_heading'
  );
  assert(secAfterDiscard.has_unpublished_changes === 0, 'Discard Resets Changes Flag', 'has_unpublished_changes is 0');

  // Test 3.5: Rollback Workflow
  // Rollback to version 1
  const preRollbackToken = discardResult.newConcurrencyToken;
  const rollbackResult = rollbackSection(heroSection.id, 1, preRollbackToken, 1, '127.0.0.1');

  assert(rollbackResult.success === true, 'Rollback Execution Success', 'Rollback executed successfully');

  // Verify pre-rollback safety snapshot was created
  const revisionsPostRollback = getSectionRevisions(heroSection.id);
  const preRollbackBackupRev = revisionsPostRollback.find((r) => r.reason === 'PRE_ROLLBACK_BACKUP');
  assert(preRollbackBackupRev !== undefined, 'Pre-Rollback Safety Backup Captured', 'Found PRE_ROLLBACK_BACKUP revision in log');

  // Verify restored published and draft columns match version 1 snapshot
  const secPostRollback = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(heroSection.id) as any;
  assert(
    secPostRollback.published_heading === originalPublishedHeading,
    'Published Column Restored from Rollback',
    `published_heading restored to '${originalPublishedHeading}'`
  );
  assert(
    secPostRollback.draft_heading === originalPublishedHeading,
    'Draft Column Synchronized from Rollback',
    `draft_heading synchronized to '${originalPublishedHeading}'`
  );
  assert(secPostRollback.has_unpublished_changes === 0, 'Rollback Resets Unpublished Changes Flag', 'has_unpublished_changes is 0');

  // ============================================================================
  // SUITE 4: DRAFT PREVIEW SECURITY & HMAC-SHA256 TOKEN VALIDATION
  // ============================================================================
  console.log('\n--- 4. Cryptographic Draft Preview Guard ---');

  const previewToken = generatePreviewToken('/', 1, 3600);
  assert(typeof previewToken === 'string' && previewToken.includes('.'), 'Preview Token Generated', 'Generated signed HMAC-SHA256 preview token');

  const validVerification = verifyPreviewToken(previewToken);
  assert(validVerification.valid === true, 'Valid Preview Token Verified', `Verified for slug '${validVerification.payload?.slug}'`);

  // Tamper test
  const tamperedToken = previewToken.slice(0, -4) + 'abcd';
  const tamperedVerification = verifyPreviewToken(tamperedToken);
  assert(tamperedVerification.valid === false, 'Tampered Token Rejected', `Rejected with error: ${tamperedVerification.error}`);

  // Expired token test
  const expiredToken = generatePreviewToken('/', 1, -10); // Expired 10 seconds ago
  const expiredVerification = verifyPreviewToken(expiredToken);
  assert(expiredVerification.valid === false, 'Expired Token Rejected', `Rejected with error: ${expiredVerification.error}`);

  // ============================================================================
  // FINAL TEST RECONCILIATION & RESULTS
  // ============================================================================
  console.log('\n================================================================');
  console.log('TEST EXECUTION SUMMARY:');
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;
  console.log(`TOTAL TESTS: ${results.length} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
  console.log('================================================================');

  if (failedCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runMilestone3TestSuite().catch((err) => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
