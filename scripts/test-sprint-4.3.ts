import { sqlite } from '../src/lib/db/client';
import { createSessionToken, generateCsrfToken } from '../src/lib/auth/session';
import crypto from 'crypto';

const BASE_URL = 'http://localhost:3001';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

function assert(condition: boolean, name: string, details?: any) {
  if (!condition) {
    results.push({ name, passed: false, error: 'Assertion failed', details });
    console.error(`  ❌ FAIL: ${name}`, details || '');
  } else {
    results.push({ name, passed: true, details });
    console.log(`  ✅ PASS: ${name}`);
  }
}

async function runTests() {
  console.log('\n============================================================');
  console.log('--- SPRINT 4.3 AUTOMATED QA VERIFICATION SUITE ---');
  console.log('============================================================\n');

  // 1. Setup Admin Authentication Sessions
  const superAdmin = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'super_admin' LIMIT 1").get() as any;
  const editor = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'editor' LIMIT 1").get() as any;

  if (!superAdmin || !editor) {
    throw new Error('Database missing required admin users for testing');
  }

  const superAdminCsrf = generateCsrfToken();
  const superAdminSession = (await createSessionToken({
    id: superAdmin.id,
    username: superAdmin.username,
    email: superAdmin.email,
    fullName: superAdmin.full_name,
    role: superAdmin.role,
    tokenVersion: superAdmin.token_version,
    mustChangePassword: superAdmin.must_change_password,
  }, superAdminCsrf)).token;

  const editorCsrf = generateCsrfToken();
  const editorSession = (await createSessionToken({
    id: editor.id,
    username: editor.username,
    email: editor.email,
    fullName: editor.full_name,
    role: editor.role,
    tokenVersion: editor.token_version,
    mustChangePassword: editor.must_change_password,
  }, editorCsrf)).token;

  const superAdminHeaders = {
    'Cookie': `nexilanka_admin_session=${superAdminSession}`,
    'X-CSRF-Token': superAdminCsrf,
    'Content-Type': 'application/json',
  };

  const editorHeaders = {
    'Cookie': `nexilanka_admin_session=${editorSession}`,
    'X-CSRF-Token': editorCsrf,
    'Content-Type': 'application/json',
  };

  console.log('--- GROUP 1: AUTHENTICATION, RBAC & CSRF BOUNDARIES ---');

  // 1.1 Unauthenticated requests
  const unauthArticlesRes = await fetch(`${BASE_URL}/api/admin/articles`);
  assert(unauthArticlesRes.status === 401, 'ART-AUTH-01: Unauthenticated GET /api/admin/articles rejected with 401');

  // 1.2 Invalid CSRF Token on write
  const invalidCsrfRes = await fetch(`${BASE_URL}/api/admin/articles`, {
    method: 'POST',
    headers: {
      'Cookie': `nexilanka_admin_session=${superAdminSession}`,
      'X-CSRF-Token': 'invalid-csrf-token-xyz',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      slug: 'csrf-test-article',
      title: 'CSRF Test',
      excerpt: 'Testing CSRF rejection',
    }),
  });
  assert(invalidCsrfRes.status === 403, 'ART-CSRF-01: Invalid CSRF token on POST rejected with 403');

  // 1.3 RBAC Permissions (Editor cannot DELETE; only super_admin)
  const testArtSlug = `qa-test-article-${Date.now()}`;
  const createArtRes = await fetch(`${BASE_URL}/api/admin/articles`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      slug: testArtSlug,
      category: 'Engineering',
      readTime: '4 min read',
      authorName: 'QA Test Bot',
      title: 'QA Autonomous Test Article',
      excerpt: 'Automated test excerpt for QA suite verification.',
      contentMarkdown: '# Autonomous QA\n\nVerifying Sprint 4.3 article lifecycle.',
      tags: ['QA', 'Automation', 'Next.js'],
      featuredImage: '/assets/insights/qa-test.webp',
      metaTitle: 'QA Autonomous Test Article | Nexilanka Insights',
      metaDescription: 'Automated test excerpt for QA suite verification.',
      isVisible: 1,
    }),
  });
  assert(createArtRes.status === 201, 'ART-CRUD-01: SuperAdmin successfully creates new article with 201');
  const createdArt = await createArtRes.json();
  const testArtId = createdArt.id;
  let currentConcurrencyToken = createdArt.concurrency_token;

  // Editor attempts deletion (must be rejected 403)
  const editorDeleteRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}`, {
    method: 'DELETE',
    headers: editorHeaders,
    body: JSON.stringify({ concurrencyToken: currentConcurrencyToken }),
  });
  assert(editorDeleteRes.status === 403, 'ART-RBAC-01: Editor role rejected with 403 on DELETE article');

  console.log('\n--- GROUP 2: INPUT VALIDATION & DUPLICATE PREVENTION ---');

  // 2.1 Missing required fields
  const missingFieldsRes = await fetch(`${BASE_URL}/api/admin/articles`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      title: 'Incomplete Article',
      // missing slug and excerpt
    }),
  });
  assert(missingFieldsRes.status === 400, 'ART-VAL-01: Missing slug/excerpt rejected with 400 Bad Request');

  // 2.2 Duplicate slug rejection
  const dupSlugRes = await fetch(`${BASE_URL}/api/admin/articles`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      slug: testArtSlug,
      title: 'Duplicate Slug Test',
      excerpt: 'Testing duplicate slug handling',
    }),
  });
  assert(dupSlugRes.status === 409, 'ART-VAL-02: Duplicate slug rejected with 409 Conflict');
  const dupJson = await dupSlugRes.json();
  assert(dupJson.code === 'DUPLICATE_SLUG', 'ART-VAL-03: Duplicate slug returns DUPLICATE_SLUG code');

  // 2.3 Non-existent article lookup returns 404
  const notFoundRes = await fetch(`${BASE_URL}/api/admin/articles/999999`, {
    headers: superAdminHeaders,
  });
  assert(notFoundRes.status === 404, 'ART-VAL-04: Non-existent article returns 404 Not Found');

  console.log('\n--- GROUP 3: DRAFT / PUBLISHED ISOLATION & PUBLIC INTEGRITY ---');

  // 3.1 Verify initial published state matches creation
  assert(createdArt.published_title === 'QA Autonomous Test Article', 'ART-ISO-01: Initial published title set on creation');
  assert(createdArt.has_unpublished_changes === 0, 'ART-ISO-02: Initial has_unpublished_changes is 0');

  // 3.2 Update Draft via PATCH
  const draftUpdateRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}`, {
    method: 'PATCH',
    headers: editorHeaders, // Editor is authorized to edit drafts
    body: JSON.stringify({
      title: 'UNPUBLISHED DRAFT TITLE - DO NOT SHOW TO PUBLIC',
      excerpt: 'Unpublished draft excerpt.',
      contentMarkdown: '# Unpublished Draft\n\nThis text must not appear publicly.',
      category: 'UI/UX Design',
      tags: ['UnpublishedTag', 'SecretDraft'],
      concurrencyToken: currentConcurrencyToken,
    }),
  });
  assert(draftUpdateRes.status === 200, 'ART-ISO-03: Editor successfully updates draft with 200 OK');
  const updatedArt = await draftUpdateRes.json();
  assert(updatedArt.draft_title === 'UNPUBLISHED DRAFT TITLE - DO NOT SHOW TO PUBLIC', 'ART-ISO-04: Draft title updated in database');
  assert(updatedArt.published_title === 'QA Autonomous Test Article', 'ART-ISO-05: Published title remains UNCHANGED in database');
  assert(updatedArt.has_unpublished_changes === 1, 'ART-ISO-06: has_unpublished_changes is now 1');
  assert(updatedArt.concurrency_token !== currentConcurrencyToken, 'ART-ISO-07: Concurrency token rotated on draft update');
  currentConcurrencyToken = updatedArt.concurrency_token;

  // 3.3 Public HTTP verification: ensure public route serves published content, NOT draft
  const publicInsightsRes = await fetch(`${BASE_URL}/insights`);
  const publicInsightsHtml = await publicInsightsRes.text();
  assert(publicInsightsHtml.includes('QA Autonomous Test Article'), 'ART-ISO-08: Public /insights serves original published title');
  assert(!publicInsightsHtml.includes('UNPUBLISHED DRAFT TITLE'), 'ART-ISO-09: Public /insights does NOT contain unpublished draft title');

  // 3.4 Public Detail HTTP verification
  const publicDetailRes = await fetch(`${BASE_URL}/insights/${testArtSlug}`);
  assert(publicDetailRes.status === 200, 'ART-ISO-10: Public /insights/[slug] returns 200 OK');
  const publicDetailHtml = await publicDetailRes.text();
  assert(publicDetailHtml.includes('QA Autonomous Test Article'), 'ART-ISO-11: Public detail page serves original published title');
  assert(!publicDetailHtml.includes('UNPUBLISHED DRAFT TITLE'), 'ART-ISO-12: Public detail page does NOT contain unpublished draft title');

  console.log('\n--- GROUP 4: DISCARD DRAFT WORKFLOW ---');

  // 4.1 Discard draft changes
  const discardRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}/discard`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({ concurrencyToken: currentConcurrencyToken }),
  });
  assert(discardRes.status === 200, 'ART-DISC-01: Discard draft returns 200 OK');
  const discardedArt = await discardRes.json();
  assert(discardedArt.draft_title === 'QA Autonomous Test Article', 'ART-DISC-02: Draft title reverted to published title');
  assert(discardedArt.has_unpublished_changes === 0, 'ART-DISC-03: has_unpublished_changes reset to 0');
  assert(discardedArt.concurrency_token !== currentConcurrencyToken, 'ART-DISC-04: Concurrency token rotated on discard');
  currentConcurrencyToken = discardedArt.concurrency_token;

  console.log('\n--- GROUP 5: PUBLISH WORKFLOW, OCC CONCURRENCY & REVISIONS ---');

  // 5.1 Re-apply a valid draft change to prepare for publish
  const reUpdateRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      title: 'QA Verified Sprint 4.3 Final Article',
      excerpt: 'Official published excerpt after independent QA verification.',
      contentMarkdown: '# QA Verified Article\n\nThis article has passed all tests.',
      tags: ['Verified', 'Sprint4.3', 'Architecture'],
      concurrencyToken: currentConcurrencyToken,
    }),
  });
  assert(reUpdateRes.status === 200, 'ART-PUB-01: Draft updated prior to publication');
  const reUpdatedArt = await reUpdateRes.json();
  currentConcurrencyToken = reUpdatedArt.concurrency_token;

  // 5.2 OCC Collision on Publish: try publishing with STALE token
  const stalePublishRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}/publish`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: 'stale-token-12345' }),
  });
  assert(stalePublishRes.status === 409, 'ART-OCC-01: Stale concurrency token rejected with 409 Conflict on publish');
  const stalePubJson = await stalePublishRes.json();
  assert(stalePubJson.code === 'CONCURRENCY_CONFLICT', 'ART-OCC-02: Conflict code is CONCURRENCY_CONFLICT');

  // 5.3 OCC Collision on Patch: try updating with STALE token
  const stalePatchRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}`, {
    method: 'PATCH',
    headers: superAdminHeaders,
    body: JSON.stringify({
      title: 'Stale Token Collision Test',
      concurrencyToken: 'stale-token-12345',
    }),
  });
  assert(stalePatchRes.status === 409, 'ART-OCC-03: Stale concurrency token rejected with 409 Conflict on patch');

  // 5.4 OCC Collision on Discard: try discarding with STALE token
  const staleDiscardRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}/discard`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: 'stale-token-12345' }),
  });
  assert(staleDiscardRes.status === 409, 'ART-OCC-04: Stale concurrency token rejected with 409 Conflict on discard');

  // 5.5 Successful Publish with current valid token
  const validPublishRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}/publish`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: currentConcurrencyToken }),
  });
  assert(validPublishRes.status === 200, 'ART-PUB-02: Publish with valid concurrency token returns 200 OK');
  const publishedArt = await validPublishRes.json();
  assert(publishedArt.published_title === 'QA Verified Sprint 4.3 Final Article', 'ART-PUB-03: Published title now equals new title');
  assert(publishedArt.has_unpublished_changes === 0, 'ART-PUB-04: has_unpublished_changes reset to 0 on publish');
  assert(publishedArt.concurrency_token !== currentConcurrencyToken, 'ART-PUB-05: Concurrency token rotated on publish');
  currentConcurrencyToken = publishedArt.concurrency_token;

  // 5.6 Verify Content Revision record was created
  const revision = sqlite.prepare("SELECT * FROM content_revisions WHERE entity_type = 'article' AND entity_id = ? ORDER BY id DESC LIMIT 1").get(testArtId) as any;
  assert(!!revision, 'ART-REV-01: Content revision snapshot recorded in database');
  assert(revision?.reason === 'MANUAL_PUBLISH', 'ART-REV-02: Revision reason is MANUAL_PUBLISH');

  // 5.7 Verify Audit Log entries exist
  const auditLogs = sqlite.prepare("SELECT * FROM admin_audit_logs WHERE entity_type = 'article' AND entity_id = ?").all(testArtId) as any[];
  assert(auditLogs.length >= 3, 'ART-AUD-01: Multiple audit log records created for article actions');

  // 5.8 Verify Public Pages updated after publication
  const postPubInsightsRes = await fetch(`${BASE_URL}/insights`);
  const postPubInsightsHtml = await postPubInsightsRes.text();
  assert(postPubInsightsHtml.includes('QA Verified Sprint 4.3 Final Article'), 'ART-PUB-06: Public /insights serves newly published title');

  const postPubDetailRes = await fetch(`${BASE_URL}/insights/${testArtSlug}`);
  assert(postPubDetailRes.status === 200, 'ART-PUB-07: Public detail page returns 200 OK');
  const postPubDetailHtml = await postPubDetailRes.text();
  assert(postPubDetailHtml.includes('QA Verified Sprint 4.3 Final Article'), 'ART-PUB-08: Public detail serves newly published title');
  assert(postPubDetailHtml.includes('Official published excerpt after independent QA verification.'), 'ART-PUB-09: Public detail serves new excerpt');
  assert(postPubDetailHtml.includes('QA Verified Article'), 'ART-PUB-10: Public detail renders Markdown heading');

  console.log('\n--- GROUP 6: DELETION & CLEANUP ---');

  // 6.1 OCC Collision on Delete: try deleting with STALE token
  const staleDeleteRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}`, {
    method: 'DELETE',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: 'stale-token-12345' }),
  });
  assert(staleDeleteRes.status === 409, 'ART-OCC-05: Stale concurrency token rejected with 409 Conflict on delete');

  // 6.2 Successful deletion with valid token
  const deleteRes = await fetch(`${BASE_URL}/api/admin/articles/${testArtId}`, {
    method: 'DELETE',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: currentConcurrencyToken }),
  });
  assert(deleteRes.status === 200, 'ART-DEL-01: SuperAdmin deletes article with 200 OK');
  const deleteJson = await deleteRes.json();
  assert(deleteJson.success === true, 'ART-DEL-02: Deletion response indicates success');

  // 6.3 Verify article no longer in database
  const deletedDbCheck = sqlite.prepare('SELECT id FROM articles WHERE id = ?').get(testArtId);
  assert(!deletedDbCheck, 'ART-DEL-03: Article record removed from database');

  // 6.4 Public route 404 verification for deleted slug
  const deletedPublicRes = await fetch(`${BASE_URL}/insights/${testArtSlug}`);
  assert(deletedPublicRes.status === 404, 'ART-DEL-04: Deleted article returns 404 on public route');

  console.log('\n--- GROUP 7: REGRESSION VALIDATION (SPRINT 4.1 & 4.2 PRESERVATION) ---');

  // 7.1 Services & Pricing (Sprint 4.1)
  const servicesRes = await fetch(`${BASE_URL}/services`);
  assert(servicesRes.status === 200, 'REG-01: Public /services returns 200 OK');
  const servicesAdminRes = await fetch(`${BASE_URL}/api/admin/services`, { headers: superAdminHeaders });
  assert(servicesAdminRes.status === 200, 'REG-02: Admin /api/admin/services returns 200 OK');

  // 7.2 Portfolio & Products (Sprint 4.2)
  const portfolioRes = await fetch(`${BASE_URL}/portfolio`);
  assert(portfolioRes.status === 200, 'REG-03: Public /portfolio returns 200 OK');
  const productsRes = await fetch(`${BASE_URL}/products`);
  assert(productsRes.status === 200, 'REG-04: Public /products returns 200 OK');

  const portfolioAdminRes = await fetch(`${BASE_URL}/api/admin/portfolio`, { headers: superAdminHeaders });
  assert(portfolioAdminRes.status === 200, 'REG-05: Admin /api/admin/portfolio returns 200 OK');
  const productsAdminRes = await fetch(`${BASE_URL}/api/admin/products`, { headers: superAdminHeaders });
  assert(productsAdminRes.status === 200, 'REG-06: Admin /api/admin/products returns 200 OK');

  // 7.3 Homepage & Admin Overview
  const homeRes = await fetch(`${BASE_URL}/`);
  assert(homeRes.status === 200, 'REG-07: Public homepage / returns 200 OK');
  const adminOverviewRes = await fetch(`${BASE_URL}/admin`, { headers: superAdminHeaders });
  assert(adminOverviewRes.status === 200, 'REG-08: Admin overview /admin returns 200 OK');

  console.log('\n============================================================');
  console.log('--- TEST SUMMARY ---');
  console.log('============================================================');
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total Tests Run: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Success Rate: ${((passed / results.length) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.error('\n❌ SPRINT 4.3 QA SUITE ENCOUNTERED FAILURES');
    process.exit(1);
  } else {
    console.log('\n🎉 SPRINT 4.3 QA SUITE PASSED WITH 100% SUCCESS RATE');
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
