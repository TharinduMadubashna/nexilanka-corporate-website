const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const BASE_URL = 'http://localhost:3001';
const EVIDENCE_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-complete-audit');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const LOG_FILE = path.join(EVIDENCE_DIR, 'isolation_occ_qa.log');
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');

const logLines = [];
function log(msg) {
  console.log(msg);
  logLines.push(msg);
}

function unescapeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function assert(condition, name, details) {
  const status = condition ? '✅ [PASS]' : '❌ [FAIL]';
  const out = `${status} ${name} — ${details}`;
  log(out);
  if (!condition) {
    throw new Error(`Assertion failed: ${name}`);
  }
}

async function run() {
  log('======================================================================');
  log('NEXILANKA CMS: DRAFT/PUBLISHED ISOLATION & OCC TOKEN QA SUITE');
  log(`Timestamp: ${new Date().toISOString()}`);
  log(`Target Server: ${BASE_URL}`);
  log('======================================================================\n');

  const db = new Database(DB_PATH);

  // 1. Authenticate as Super-Admin
  log('--- Step 1: Super-Admin Session Authentication ---');
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' })
  });
  const loginData = await loginRes.json();
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const sessionCookieMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  const sessionCookie = sessionCookieMatch ? sessionCookieMatch[1] : null;
  const csrfToken = loginData.csrfToken;

  assert(sessionCookie !== null, 'Super-Admin Authenticated', `Session Cookie: ${sessionCookie.slice(0, 20)}...`);

  // 2. Query Initial Database State for Section 1 (Hero)
  log('\n--- Step 2: Query Initial Database State for Section 1 (Hero) ---');
  const initialSection = db.prepare('SELECT * FROM page_sections WHERE id = 1').get();
  log(`Section ID: ${initialSection.id}, Key: ${initialSection.section_key}`);
  log(`Published Heading: "${initialSection.published_heading}"`);
  log(`Draft Heading: "${initialSection.draft_heading}"`);
  log(`Current Concurrency Token: "${initialSection.concurrency_token}"`);

  // Target baseline published heading
  const originalPublishedHeading = 'Enterprise Technology & Modern Digital Solutions';
  const currentToken = initialSection.concurrency_token;

  // 3. Update Draft Heading (PUT /api/admin/sections/1)
  log('\n--- Step 3: Update Draft Heading with Valid OCC Concurrency Token ---');
  const testDraftHeading = `Enterprise Digital Transformation & AI Solutions [DRAFT QA ${Date.now()}]`;
  const draftUpdateRes = await fetch(`${BASE_URL}/api/admin/sections/1`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      heading: testDraftHeading,
      concurrencyToken: currentToken
    })
  });
  log(`PUT Status: ${draftUpdateRes.status}`);
  const draftUpdateData = await draftUpdateRes.json();
  log(`PUT Response: ${JSON.stringify(draftUpdateData)}`);

  assert(draftUpdateRes.status === 200, 'Draft Update Success', `HTTP 200 returned`);
  assert(typeof draftUpdateData.newConcurrencyToken === 'string', 'Token Rotation', `New Token: ${draftUpdateData.newConcurrencyToken}`);
  assert(draftUpdateData.newConcurrencyToken !== currentToken, 'Token Uniqueness', 'Concurrency token successfully rotated');

  const rotatedToken1 = draftUpdateData.newConcurrencyToken;

  // 4. Verify Draft/Published Isolation via Public Route GET /
  log('\n--- Step 4: Verify Draft/Published Isolation on Public Route (GET /) ---');
  const publicRes1 = await fetch(`${BASE_URL}/`);
  assert(publicRes1.status === 200, 'Public Route HTTP 200', 'Homepage accessible');
  const htmlRaw1 = await publicRes1.text();
  const htmlDecoded1 = unescapeHtml(htmlRaw1);

  const containsDraftHeading = htmlDecoded1.includes(testDraftHeading);
  const containsOriginalPublished = htmlDecoded1.includes(originalPublishedHeading);

  log(`Public HTML contains draft heading? ${containsDraftHeading}`);
  log(`Public HTML contains original published heading? ${containsOriginalPublished}`);

  assert(!containsDraftHeading, 'Draft Isolation Confirmed', 'Public homepage strictly DOES NOT render the unapproved draft heading');
  assert(containsOriginalPublished, 'Published Integrity Confirmed', 'Public homepage continues rendering the published heading');

  // 5. Test Optimistic Concurrency Control (OCC) Rejection with Stale Token
  log('\n--- Step 5: Test OCC Stale Token Conflict Rejection (HTTP 409) ---');
  const staleTokenRes = await fetch(`${BASE_URL}/api/admin/sections/1`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      heading: 'Conflicting Concurrent Update Attempt',
      concurrencyToken: currentToken // Stale token
    })
  });
  log(`Stale Token Status: ${staleTokenRes.status}`);
  const staleTokenData = await staleTokenRes.json();
  log(`Stale Token Response: ${JSON.stringify(staleTokenData)}`);

  assert(staleTokenRes.status === 409, 'OCC Stale Token Rejection (HTTP 409)', `Expected 409 Conflict, got ${staleTokenRes.status}`);
  assert(staleTokenData.code === 'CONCURRENCY_CONFLICT', 'OCC Conflict Code', `Error code: ${staleTokenData.code}`);

  // 6. Publish Section with Valid Rotated Token (POST /api/admin/sections/1/publish)
  log('\n--- Step 6: Publish Section with Rotated Concurrency Token ---');
  const publishRes = await fetch(`${BASE_URL}/api/admin/sections/1/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: rotatedToken1
    })
  });
  log(`Publish Status: ${publishRes.status}`);
  const publishData = await publishRes.json();
  log(`Publish Response: ${JSON.stringify(publishData)}`);

  assert(publishRes.status === 200, 'Publish Success', `Published Version ${publishData.versionNumber}`);
  assert(typeof publishData.newConcurrencyToken === 'string', 'Publish Token Rotation', `Rotated to: ${publishData.newConcurrencyToken}`);

  const rotatedToken2 = publishData.newConcurrencyToken;

  // 7. Verify Public Route Displays Newly Published Heading
  log('\n--- Step 7: Verify Public Route (GET /) Renders Updated Published Heading ---');
  const publicRes2 = await fetch(`${BASE_URL}/`);
  const htmlRaw2 = await publicRes2.text();
  const htmlDecoded2 = unescapeHtml(htmlRaw2);
  const containsNewPublished = htmlDecoded2.includes(testDraftHeading);

  log(`Public HTML contains new published heading? ${containsNewPublished}`);
  assert(containsNewPublished, 'Publish Immediate Propagation', 'Public homepage immediately reflects published content');

  // 8. Rollback / Restore Original Heading & Verify Public Route
  log('\n--- Step 8: Restore Original Heading and Re-Publish for Clean Workspace ---');
  // Update draft back to original
  const restoreDraftRes = await fetch(`${BASE_URL}/api/admin/sections/1`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      heading: originalPublishedHeading,
      concurrencyToken: rotatedToken2
    })
  });
  const restoreDraftData = await restoreDraftRes.json();
  assert(restoreDraftRes.status === 200, 'Restore Draft Success', 'Draft reset to original');

  // Publish original
  const restorePublishRes = await fetch(`${BASE_URL}/api/admin/sections/1/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: restoreDraftData.newConcurrencyToken
    })
  });
  const restorePublishData = await restorePublishRes.json();
  assert(restorePublishRes.status === 200, 'Restore Publish Success', `Restored and published Version ${restorePublishData.versionNumber}`);

  // Final check on public route
  const publicRes3 = await fetch(`${BASE_URL}/`);
  const htmlRaw3 = await publicRes3.text();
  const htmlDecoded3 = unescapeHtml(htmlRaw3);
  assert(htmlDecoded3.includes(originalPublishedHeading), 'Original Heading Restored', 'Public route verified restored to original state');
  assert(!htmlDecoded3.includes(testDraftHeading), 'Temporary Test String Removed', 'No residual test content remaining');

  log('\n======================================================================');
  log('🎉 VERDICT: DRAFT/PUBLISHED ISOLATION & OCC TOKEN QA PASSED 100%');
  log('======================================================================');

  fs.writeFileSync(LOG_FILE, logLines.join('\n'), 'utf8');
  console.log(`Log saved to: ${LOG_FILE}`);
  db.close();
}

run().catch((err) => {
  console.error('Test Suite Failed:', err);
  logLines.push(`FATAL ERROR: ${err.message}`);
  fs.writeFileSync(LOG_FILE, logLines.join('\n'), 'utf8');
  process.exit(1);
});
