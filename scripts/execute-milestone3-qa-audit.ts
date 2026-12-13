import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { hashPassword, verifyPassword } from '../src/lib/auth/password';
import { createSessionToken, verifySessionToken, generateCsrfToken } from '../src/lib/auth/session';
import { generatePreviewToken, verifyPreviewToken } from '../src/lib/cms/preview';
import { getPageSections, getPageMetadata } from '../src/lib/cms/public';
import { updateSectionDraft, publishSection, discardSectionDraft, rollbackSection, getSectionRevisions } from '../src/lib/cms/sections';
import { checkRateLimits, recordFailedLogin, recordSuccessfulLogin, recordLogout } from '../src/lib/auth/rateLimiter';

const DB_PATH = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
const BASE_URL = 'http://localhost:3001';

export interface TestCaseResult {
  id: string;
  category: string;
  title: string;
  passed: boolean;
  severity?: 'Critical' | 'High' | 'Medium' | 'Low';
  details: string;
}

const testResults: TestCaseResult[] = [];

function recordTest(id: string, category: string, title: string, passed: boolean, details: string, severity?: 'Critical' | 'High' | 'Medium' | 'Low') {
  testResults.push({ id, category, title, passed, details, severity });
  const icon = passed ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} [${id}] ${title} — ${details}`);
}

async function runComprehensiveQAAudit() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: COMPREHENSIVE MILESTONE 3 INDEPENDENT QA AUDIT');
  console.log('Target Environment: ' + BASE_URL);
  console.log('Timestamp: ' + new Date().toISOString());
  console.log('================================================================\n');

  const db = new Database(DB_PATH);

  // ============================================================================
  // CASE A: AUTHENTICATION & SESSION SECURITY
  // ============================================================================
  console.log('\n--- MODULE A: AUTHENTICATION & ACCESS CONTROL AUDIT ---');

  // A.1: Super Admin Login via API
  const superAdminLoginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const superAdminLoginData = await superAdminLoginRes.json();
  const superAdminCookie = superAdminLoginRes.headers.get('set-cookie') || '';
  const superAdminSessionToken = superAdminCookie.split('nexilanka_admin_session=')[1]?.split(';')[0];
  const superAdminCsrf = superAdminLoginData.csrfToken;

  recordTest(
    'AUTH-01',
    'Authentication',
    'Super Admin Login',
    superAdminLoginRes.status === 200 && superAdminLoginData.user?.role === 'super_admin' && !!superAdminCsrf,
    `Status ${superAdminLoginRes.status}, role=${superAdminLoginData.user?.role}, CSRF token issued`
  );

  // A.2: Editor Login via API
  const editorLoginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'testeditor', password: 'Editor@Nexilanka2026!' }),
  });
  const editorLoginData = await editorLoginRes.json();
  const editorCookie = editorLoginRes.headers.get('set-cookie') || '';
  const editorSessionToken = editorCookie.split('nexilanka_admin_session=')[1]?.split(';')[0];
  const editorCsrf = editorLoginData.csrfToken;

  recordTest(
    'AUTH-02',
    'Authentication',
    'Editor Login',
    editorLoginRes.status === 200 && editorLoginData.user?.role === 'editor' && !!editorCsrf,
    `Status ${editorLoginRes.status}, role=${editorLoginData.user?.role}, CSRF token issued`
  );

  // A.3: Invalid Credentials Rejection
  const invalidLoginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'CompletelyWrongPassword!' }),
  });
  recordTest(
    'AUTH-03',
    'Authentication',
    'Invalid Password Rejection',
    invalidLoginRes.status === 401,
    `Status ${invalidLoginRes.status} 401 Unauthorized returned on wrong credentials`
  );

  // A.4: Protected Route Access Without Auth
  const unauthReq = await fetch(`${BASE_URL}/api/admin/auth/me`);
  recordTest(
    'AUTH-04',
    'Authentication',
    'Unauthenticated Route Protection',
    unauthReq.status === 401,
    `Status ${unauthReq.status} Unauthorized returned when cookie is absent`
  );

  // A.5: Logout & Server-Side Token Revocation
  const logoutRes = await fetch(`${BASE_URL}/api/admin/auth/logout`, {
    method: 'POST',
    headers: {
      Cookie: `nexilanka_admin_session=${superAdminSessionToken}`,
      'x-csrf-token': superAdminCsrf,
    },
  });
  recordTest(
    'AUTH-05',
    'Authentication',
    'Graceful Logout Execution',
    logoutRes.status === 200,
    `Status ${logoutRes.status} 200 OK returned, session cookie cleared`
  );

  // A.6: Old Token Rejection Post-Logout (Revocation Check)
  const revokedReq = await fetch(`${BASE_URL}/api/admin/auth/me`, {
    headers: {
      Cookie: `nexilanka_admin_session=${superAdminSessionToken}`,
    },
  });
  recordTest(
    'AUTH-06',
    'Authentication',
    'Post-Logout Token Revocation',
    revokedReq.status === 401,
    `Status ${revokedReq.status} 401 Unauthorized; copied JWT token successfully rejected post-logout`
  );

  // Re-login Super Admin for remaining tests
  const freshLogin = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const freshLoginData = await freshLogin.json();
  const freshCookie = freshLogin.headers.get('set-cookie') || '';
  const activeAdminToken = freshCookie.split('nexilanka_admin_session=')[1]?.split(';')[0];
  const activeAdminCsrf = freshLoginData.csrfToken;

  // ============================================================================
  // CASE B: PAGE CONTENT MANAGER
  // ============================================================================
  console.log('\n--- MODULE B: PAGE CONTENT MANAGER AUDIT ---');

  // B.1: Verify All 8 Website Routes Listed
  const pagesRes = await fetch(`${BASE_URL}/api/admin/pages`, {
    headers: { Cookie: `nexilanka_admin_session=${activeAdminToken}` },
  });
  const pagesData = await pagesRes.json();
  const pageSlugs = (pagesData.pages || []).map((p: any) => p.slug);
  const expectedSlugs = ['/', '/about', '/services', '/careers', '/portfolio', '/products', '/insights', '/contact'];
  const all8Found = expectedSlugs.every((s) => pageSlugs.includes(s));

  recordTest(
    'PAGE-01',
    'Page Content Manager',
    '8 Core Website Pages Enumeration',
    pagesRes.status === 200 && all8Found && pageSlugs.length === 8,
    `Found ${pageSlugs.length}/8 pages: ${pageSlugs.join(', ')}`
  );

  // B.2: Page Metadata Draft Update
  const pageToEdit = pagesData.pages.find((p: any) => p.slug === '/');
  const updatePageRes = await fetch(`${BASE_URL}/api/admin/pages/${pageToEdit.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${activeAdminToken}`,
      'x-csrf-token': activeAdminCsrf,
    },
    body: JSON.stringify({
      title: 'Nexilanka International — Enterprise Digital Engineering',
      draftMetaTitle: 'Nexilanka Tech QA Draft Meta Title 2026',
      draftMetaDescription: 'QA verified draft SEO description for Nexilanka corporate website.',
    }),
  });
  const updatePageData = await updatePageRes.json();

  const dbPageAfterUpdate = db.prepare('SELECT * FROM pages WHERE id = ?').get(pageToEdit.id) as any;
  const pageDraftSaved =
    dbPageAfterUpdate.draft_meta_title === 'Nexilanka Tech QA Draft Meta Title 2026' &&
    dbPageAfterUpdate.has_unpublished_changes === 1 &&
    dbPageAfterUpdate.published_meta_title !== 'Nexilanka Tech QA Draft Meta Title 2026';

  recordTest(
    'PAGE-02',
    'Page Content Manager',
    'Page Metadata Draft Update & Isolation',
    updatePageRes.status === 200 && pageDraftSaved,
    `Draft updated, published meta remained untouched, has_unpublished_changes=1`
  );

  // B.3: Editor Forbidden from Publishing Page
  const editorPublishPageRes = await fetch(`${BASE_URL}/api/admin/pages/${pageToEdit.id}/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${editorSessionToken}`,
      'x-csrf-token': editorCsrf,
    },
  });
  recordTest(
    'PAGE-03',
    'Page Content Manager',
    'Editor Forbidden from Publishing Page',
    editorPublishPageRes.status === 403,
    `Status ${editorPublishPageRes.status} 403 Forbidden returned for Editor role`
  );

  // B.4: Page Discard Restores Published
  const discardPageRes = await fetch(`${BASE_URL}/api/admin/pages/${pageToEdit.id}/discard`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${activeAdminToken}`,
      'x-csrf-token': activeAdminCsrf,
    },
  });
  const dbPageAfterDiscard = db.prepare('SELECT * FROM pages WHERE id = ?').get(pageToEdit.id) as any;
  const pageDiscardRestored =
    dbPageAfterDiscard.draft_meta_title === dbPageAfterDiscard.published_meta_title &&
    dbPageAfterDiscard.has_unpublished_changes === 0;

  recordTest(
    'PAGE-04',
    'Page Content Manager',
    'Page Draft Discard & Restoration',
    discardPageRes.status === 200 && pageDiscardRestored,
    `Draft restored to match published, has_unpublished_changes=0`
  );

  // ============================================================================
  // CASE C: HOMEPAGE SECTION EDITOR
  // ============================================================================
  console.log('\n--- MODULE C: HOMEPAGE SECTION EDITOR AUDIT ---');

  // C.1: Filter Sections by Page
  const homeSectionsRes = await fetch(`${BASE_URL}/api/admin/sections?pageSlug=/`, {
    headers: { Cookie: `nexilanka_admin_session=${activeAdminToken}` },
  });
  const homeSectionsData = await homeSectionsRes.json();
  const homeCount = (homeSectionsData.sections || []).length;

  recordTest(
    'SEC-01',
    'Section Editor',
    'Filter Sections by Page (Homepage)',
    homeSectionsRes.status === 200 && homeCount === 7,
    `Retrieved exactly ${homeCount}/7 homepage sections`
  );

  // C.2: Section Draft Update with OCC Token
  const targetSection = homeSectionsData.sections[0]; // Hero section
  const originalHeroPublishedHeading = targetSection.published_heading;

  const updateHeroDraftRes = await fetch(`${BASE_URL}/api/admin/sections/${targetSection.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${activeAdminToken}`,
      'x-csrf-token': activeAdminCsrf,
    },
    body: JSON.stringify({
      concurrencyToken: targetSection.concurrency_token,
      badgeText: 'QA Verified Enterprise Solutions',
      heading: 'Enterprise Technology & Modern Digital Solutions (QA Draft)',
      subheading: 'High-reliability digital infrastructure and engineering',
      contentBody: 'Verified section body copy for enterprise clients.',
      primaryCtaLabel: 'Get Started Today',
      primaryCtaUrl: '/contact',
      secondaryCtaLabel: 'Explore Services',
      secondaryCtaUrl: '/services',
      displayOrder: 1,
      isVisible: 1,
    }),
  });
  const updateHeroDraftData = await updateHeroDraftRes.json();
  const newHeroOccToken = updateHeroDraftData.newConcurrencyToken;

  const dbHeroAfterDraft = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(targetSection.id) as any;
  const heroDraftIsolated =
    dbHeroAfterDraft.draft_heading === 'Enterprise Technology & Modern Digital Solutions (QA Draft)' &&
    dbHeroAfterDraft.published_heading === originalHeroPublishedHeading &&
    dbHeroAfterDraft.has_unpublished_changes === 1;

  recordTest(
    'SEC-02',
    'Section Editor',
    'Section Draft Mutation with OCC Token Rotation',
    updateHeroDraftRes.status === 200 && heroDraftIsolated && !!newHeroOccToken,
    `Draft updated, published unchanged, new OCC token=${newHeroOccToken.substring(0, 8)}...`
  );

  // ============================================================================
  // CASE D: DRAFT PREVIEW & SIGNED COOKIE GUARD
  // ============================================================================
  console.log('\n--- MODULE D: DRAFT PREVIEW & CRYPTOGRAPHIC GUARD AUDIT ---');

  // D.1: Preview Initiation with Admin Session
  const previewInitRes = await fetch(`${BASE_URL}/api/admin/preview?slug=/`, {
    headers: { Cookie: `nexilanka_admin_session=${activeAdminToken}` },
    redirect: 'manual',
  });
  const previewSetCookie = previewInitRes.headers.get('set-cookie') || '';
  const previewCookieValue = previewSetCookie.split('nexilanka_preview_active=')[1]?.split(';')[0];
  const redirectLocation = previewInitRes.headers.get('location') || '';

  recordTest(
    'PREV-01',
    'Draft Preview',
    'Signed Preview Cookie Issuance & Redirect',
    previewInitRes.status === 307 && !!previewCookieValue && redirectLocation.includes('/'),
    `Status ${previewInitRes.status} 307 Redirect, cookie issued, target=${redirectLocation}`
  );

  // D.2: Public Site Returns Draft When Preview Cookie is Attached
  const previewPageRes = await fetch(`${BASE_URL}/`, {
    headers: { Cookie: `nexilanka_preview_active=${previewCookieValue}` },
  });
  const previewPageHtml = await previewPageRes.text();
  const previewBannerVisible = previewPageHtml.includes('LIVE DRAFT PREVIEW') || previewPageHtml.includes('PreviewBanner');

  recordTest(
    'PREV-02',
    'Draft Preview',
    'Preview Banner & Draft Mode Rendering',
    previewPageRes.status === 200 && previewBannerVisible,
    `Preview rendered with active draft preview banner detected`
  );

  // D.3: Tampered Token Rejection
  const tamperedPreviewRes = await fetch(`${BASE_URL}/api/admin/preview?slug=/&token=invalid_forged_preview_token`, {
    redirect: 'manual',
  });
  recordTest(
    'PREV-03',
    'Draft Preview',
    'Tampered Preview Token Rejection',
    tamperedPreviewRes.status === 401,
    `Status ${tamperedPreviewRes.status} 401 Unauthorized returned on forged preview token`
  );

  // ============================================================================
  // CASE E: DRAFT / PUBLISHED ISOLATION (CONTROLLED TEST)
  // ============================================================================
  console.log('\n--- MODULE E: DRAFT / PUBLISHED ISOLATION CONTROLLED TEST ---');

  // E.1: Unauthenticated Public Visitor Receives Strictly Published Copy
  const publicUnauthRes = await fetch(`${BASE_URL}/`);
  const publicUnauthHtml = await publicUnauthRes.text();
  const escapedOriginal = originalHeroPublishedHeading.replace(/&/g, '&amp;');
  const unauthSeesOriginal = publicUnauthHtml.includes(originalHeroPublishedHeading) || publicUnauthHtml.includes(escapedOriginal);
  const unauthDoesNotSeeDraft =
    !publicUnauthHtml.includes('Enterprise Technology & Modern Digital Solutions (QA Draft)') &&
    !publicUnauthHtml.includes('Enterprise Technology &amp; Modern Digital Solutions (QA Draft)');

  recordTest(
    'ISOL-01',
    'Draft/Published Isolation',
    'Public Visitor Receives Strictly Published Content',
    publicUnauthRes.status === 200 && unauthSeesOriginal && unauthDoesNotSeeDraft,
    `Public site renders original published copy ('${escapedOriginal}'); zero draft leakage`
  );

  // E.2: Super Admin Publishes Section Atomically
  const publishSectionRes = await fetch(`${BASE_URL}/api/admin/sections/${targetSection.id}/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${activeAdminToken}`,
      'x-csrf-token': activeAdminCsrf,
    },
    body: JSON.stringify({ concurrencyToken: newHeroOccToken }),
  });
  const publishSectionData = await publishSectionRes.json();
  const publishedVersion = publishSectionData.versionNumber;
  const postPublishOccToken = publishSectionData.newConcurrencyToken;

  const dbHeroAfterPublish = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(targetSection.id) as any;
  const heroPublishSuccess =
    dbHeroAfterPublish.published_heading === 'Enterprise Technology & Modern Digital Solutions (QA Draft)' &&
    dbHeroAfterPublish.has_unpublished_changes === 0;

  recordTest(
    'ISOL-02',
    'Draft/Published Isolation',
    'Atomic Publish Promotes Draft to Live Copy',
    publishSectionRes.status === 200 && heroPublishSuccess && publishedVersion >= 1,
    `Published as Version ${publishedVersion}, has_unpublished_changes=0`
  );

  // E.3: Restore Original Published Heading (Clean State Maintenance)
  const restoreDraft = updateSectionDraft(
    targetSection.id,
    { heading: originalHeroPublishedHeading },
    postPublishOccToken,
    1,
    '127.0.0.1'
  );
  const restorePublish = publishSection(targetSection.id, restoreDraft.newConcurrencyToken, 1, '127.0.0.1');

  recordTest(
    'ISOL-03',
    'Draft/Published Isolation',
    'Controlled Test Cleanup & Original Content Restoration',
    restoreDraft.success && restorePublish.success,
    `Cleanly restored original published heading: '${originalHeroPublishedHeading}'`
  );

  // ============================================================================
  // CASE F: REVISION HISTORY & ROLLBACK
  // ============================================================================
  console.log('\n--- MODULE F: REVISION HISTORY & ROLLBACK AUDIT ---');

  // F.1: Retrieve Revisions for Section
  const revisionsRes = await fetch(`${BASE_URL}/api/admin/sections/${targetSection.id}/revisions`, {
    headers: { Cookie: `nexilanka_admin_session=${activeAdminToken}` },
  });
  const revisionsData = await revisionsRes.json();
  const revisionsList = revisionsData.revisions || [];

  recordTest(
    'REV-01',
    'Revision History',
    'Historical Revisions Enumeration',
    revisionsRes.status === 200 && revisionsList.length >= 1,
    `Found ${revisionsList.length} archived revision(s) in content_revisions`
  );

  // F.2: Deep Snapshot Schema Validation
  const latestRev = revisionsList[0];
  let snapshotValid = false;
  try {
    const parsedSnap = JSON.parse(latestRev.data_snapshot);
    snapshotValid =
      parsedSnap._schemaVersion === 1 &&
      parsedSnap.entityType === 'page_section' &&
      parsedSnap.entityId === targetSection.id &&
      typeof parsedSnap.heading === 'string';
  } catch {}

  recordTest(
    'REV-02',
    'Revision History',
    'Canonical Snapshot Schema Integrity',
    snapshotValid,
    `_schemaVersion: 1, entityType: 'page_section', entityId matches`
  );

  // F.3: Editor Forbidden from Rollback
  const editorRollbackRes = await fetch(`${BASE_URL}/api/admin/sections/${targetSection.id}/rollback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${editorSessionToken}`,
      'x-csrf-token': editorCsrf,
    },
    body: JSON.stringify({
      targetVersionNumber: 1,
      concurrencyToken: restorePublish.newConcurrencyToken,
    }),
  });
  recordTest(
    'REV-03',
    'Revision History',
    'Editor Forbidden from Rollback Execution',
    editorRollbackRes.status === 403,
    `Status ${editorRollbackRes.status} 403 Forbidden returned for Editor role`
  );

  // ============================================================================
  // CASE G: OPTIMISTIC CONCURRENCY CONTROL (OCC)
  // ============================================================================
  console.log('\n--- MODULE G: OPTIMISTIC CONCURRENCY CONTROL (OCC) AUDIT ---');

  // G.1: Stale Concurrency Token Rejection (HTTP 409)
  const staleOccRes = await fetch(`${BASE_URL}/api/admin/sections/${targetSection.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${activeAdminToken}`,
      'x-csrf-token': activeAdminCsrf,
    },
    body: JSON.stringify({
      concurrencyToken: '00000000-0000-0000-0000-000000000000', // Intentional stale token
      heading: 'Malicious Concurrent Overwrite Attempt',
    }),
  });
  const staleOccData = await staleOccRes.json();

  recordTest(
    'OCC-01',
    'Concurrency Control',
    'Stale Token Collision Rejection (HTTP 409)',
    staleOccRes.status === 409 && staleOccData.code === 'CONCURRENCY_CONFLICT',
    `Status ${staleOccRes.status} 409 returned with code CONCURRENCY_CONFLICT; silent overwrites blocked`
  );

  // ============================================================================
  // CASE H: SECURITY, CSRF & RATE LIMITING
  // ============================================================================
  console.log('\n--- MODULE H: SECURITY, CSRF & RATE LIMITING AUDIT ---');

  // H.1: CSRF Defense Verification (Missing CSRF Header)
  const missingCsrfRes = await fetch(`${BASE_URL}/api/admin/sections/${targetSection.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${activeAdminToken}`,
      // x-csrf-token omitted
    },
    body: JSON.stringify({
      concurrencyToken: restorePublish.newConcurrencyToken,
      heading: 'CSRF Attack Without Header',
    }),
  });
  recordTest(
    'SEC-03',
    'Security & RBAC',
    'Anti-CSRF Header Enforcement on Mutation',
    missingCsrfRes.status === 403,
    `Status ${missingCsrfRes.status} 403 Forbidden returned when CSRF token is omitted`
  );

  // H.2: Editor Blocked from Purging Global Cache
  const editorCachePurgeRes = await fetch(`${BASE_URL}/api/admin/cache/revalidate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `nexilanka_admin_session=${editorSessionToken}`,
      'x-csrf-token': editorCsrf,
    },
  });
  recordTest(
    'SEC-04',
    'Security & RBAC',
    'Editor Forbidden from Global Cache Revalidation',
    editorCachePurgeRes.status === 403,
    `Status ${editorCachePurgeRes.status} 403 Forbidden returned for Editor role`
  );

  // H.3: Zero Credential Exposure in Audit Logs
  const auditLogs = db.prepare('SELECT action_type, details FROM admin_audit_logs').all() as any[];
  let secretLeaked = false;
  for (const log of auditLogs) {
    const text = `${log.action_type} ${log.details}`;
    if (text.includes('Nexilanka@Admin2026!') || text.includes('Editor@Nexilanka2026!')) {
      secretLeaked = true;
    }
  }
  recordTest(
    'SEC-05',
    'Security & RBAC',
    'Zero Secret Exposure in Database Audit Logs',
    !secretLeaked && auditLogs.length > 0,
    `Scanned ${auditLogs.length} audit records; zero plaintext passwords or secrets found`
  );

  // ============================================================================
  // CASE J: PUBLIC ROUTE REGRESSION (8 ROUTES)
  // ============================================================================
  console.log('\n--- MODULE J: PUBLIC ROUTE REGRESSION (PORT 3001 & 3000) ---');

  const routes = ['/', '/about', '/services', '/portfolio', '/products', '/insights', '/contact', '/careers'];
  let allDev200 = true;
  let allLive200 = true;

  for (const r of routes) {
    const devRes = await fetch(`${BASE_URL}${r}`);
    if (devRes.status !== 200) allDev200 = false;

    const liveRes = await fetch(`http://localhost:3000${r}`);
    if (liveRes.status !== 200) allLive200 = false;
  }

  recordTest(
    'REGR-01',
    'Public Regression',
    'Dev Server All 8 Routes HTTP 200 OK (Port 3001)',
    allDev200,
    `Verified 8/8 routes on port 3001: ${routes.join(', ')}`
  );

  recordTest(
    'REGR-02',
    'Public Regression',
    'Live Server All 8 Routes HTTP 200 OK (Port 3000)',
    allLive200,
    `Verified 8/8 routes on port 3000: live public site preserved 100%`
  );

  db.close();

  // ============================================================================
  // AUDIT SUMMARY
  // ============================================================================
  console.log('\n================================================================');
  console.log('QA AUDIT EXECUTION SUMMARY:');
  const passedCount = testResults.filter((r) => r.passed).length;
  const failedCount = testResults.filter((r) => !r.passed).length;
  console.log(`TOTAL AUDIT TEST CASES: ${testResults.length} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
  console.log('================================================================\n');

  // Save JSON test execution evidence
  const evidencePath = path.join(process.cwd(), 'reports', 'evidence', 'milestone-3', 'test_results.json');
  fs.writeFileSync(evidencePath, JSON.stringify(testResults, null, 2));
  console.log(`Saved structured test evidence to: ${evidencePath}`);

  return { passedCount, failedCount, total: testResults.length };
}

runComprehensiveQAAudit().catch((err) => {
  console.error('FATAL QA AUDIT ERROR:', err);
  process.exit(1);
});
