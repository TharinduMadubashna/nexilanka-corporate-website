const fs = require('fs');
const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));

const BASE_URL = 'http://localhost:3001';
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');
const EVIDENCE_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-final-verification');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const LOG_FILE = path.join(EVIDENCE_DIR, 'homepage_stats_verification.log');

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
    throw new Error(`Assertion failed: ${name} (${details})`);
  }
}

async function run() {
  log('======================================================================');
  log('NEXILANKA CMS: HOMEPAGE SECTION 6 (stats_counter) INDEPENDENT QA SUITE');
  log(`Timestamp: ${new Date().toISOString()}`);
  log(`Target Server: ${BASE_URL}`);
  log('======================================================================\n');

  const db = new Database(DB_PATH, { readonly: true });

  // -------------------------------------------------------------------------
  // TEST 1: Dynamic Heading & Subheading from Database
  // -------------------------------------------------------------------------
  log('--- TEST 1: Dynamic Heading & Subheading on Homepage ---');
  const sec6 = db.prepare('SELECT * FROM page_sections WHERE section_key = ?').get('stats_counter');
  assert(!!sec6, 'Section 6 Record Exists', `Found section id=${sec6.id}, key=${sec6.section_key}`);
  
  const homeRes = await fetch(`${BASE_URL}/`);
  assert(homeRes.status === 200, 'Homepage HTTP 200', `Status: ${homeRes.status}`);
  const homeHtmlRaw = await homeRes.text();
  const homeHtml = unescapeHtml(homeHtmlRaw);

  const hasBadge = homeHtml.includes(sec6.published_badge_text);
  const hasHeading = homeHtml.includes(sec6.published_heading);
  const hasSubheading = homeHtml.includes(sec6.published_subheading);

  assert(hasBadge, 'Stats Badge Matches DB', `Found: "${sec6.published_badge_text}"`);
  assert(hasHeading, 'Stats Heading Matches DB', `Found: "${sec6.published_heading}"`);
  assert(hasSubheading, 'Stats Subheading Matches DB', `Found: "${sec6.published_subheading}"`);

  // -------------------------------------------------------------------------
  // Authenticate as Super-Admin for Tests 2 & 3
  // -------------------------------------------------------------------------
  log('\n--- Admin Authentication for Mutation Tests ---');
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' })
  });
  assert(loginRes.status === 200, 'Admin Login Success', `Status: ${loginRes.status}`);
  const loginData = await loginRes.json();
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const tokenMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  const sessionCookie = tokenMatch ? tokenMatch[1] : null;
  const csrfToken = loginData.csrfToken;
  assert(!!sessionCookie && !!csrfToken, 'Admin Session & CSRF Acquired', `csrfToken prefix: ${csrfToken.substring(0, 8)}`);

  // -------------------------------------------------------------------------
  // TEST 2: Draft/Published Isolation on stats_counter
  // -------------------------------------------------------------------------
  log('\n--- TEST 2: Draft/Published Isolation on stats_counter ---');
  const initialSec6 = db.prepare('SELECT * FROM page_sections WHERE id = ?').get(sec6.id);
  const testDraftHeading = `Enterprise Scale Metrics (QA Draft ${Date.now()})`;
  log(`Generated isolated draft heading: "${testDraftHeading}"`);

  // 2.1 Update draft via PATCH /api/admin/sections/6
  const patchDraftRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: initialSec6.concurrency_token,
      heading: testDraftHeading,
      isVisible: 1
    })
  });
  assert(patchDraftRes.status === 200, 'Draft Updated via PATCH', `Status: ${patchDraftRes.status}`);
  const patchDraftData = await patchDraftRes.json();
  const postDraftToken = patchDraftData.newConcurrencyToken;
  assert(postDraftToken !== initialSec6.concurrency_token, 'OCC Token Rotated', `New Token: ${postDraftToken}`);

  // 2.2 Verify public GET / strictly does NOT show the draft heading
  const pubAfterDraftRes = await fetch(`${BASE_URL}/`);
  const pubAfterDraftHtml = unescapeHtml(await pubAfterDraftRes.text());
  assert(!pubAfterDraftHtml.includes(testDraftHeading), 'Public Site Draft Isolation', 'Public visitors strictly do NOT see draft heading');
  assert(pubAfterDraftHtml.includes(initialSec6.published_heading), 'Public Site Published Continuity', `Public visitors see published heading: "${initialSec6.published_heading}"`);

  // 2.3 Verify preview session DOES show the draft heading
  const previewTokenRes = await fetch(`${BASE_URL}/api/admin/preview`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({ slug: '/' })
  });
  assert(previewTokenRes.status === 200, 'Preview Token Endpoint Success', `Status: ${previewTokenRes.status}`);
  const previewData = await previewTokenRes.json();
  const prevCookieHeader = previewTokenRes.headers.get('set-cookie') || '';
  const prevMatch = prevCookieHeader.match(/nexilanka_preview_active=([^;]+)/);
  const previewCookie = previewData.token || (prevMatch ? prevMatch[1] : null);
  assert(!!previewCookie, 'Preview Session Cookie Obtained', 'Signed preview session active');

  const previewPageRes = await fetch(`${BASE_URL}/`, {
    headers: { 'Cookie': `nexilanka_preview_active=${previewCookie}` }
  });
  const previewPageHtml = unescapeHtml(await previewPageRes.text());
  assert(previewPageHtml.includes(testDraftHeading), 'Preview Session Shows Draft', 'Preview visitor sees updated draft heading');

  // 2.4 Publish Section 6 via POST /api/admin/sections/6/publish
  const publishRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: postDraftToken,
      reason: 'QA Test Publish Promotion'
    })
  });
  assert(publishRes.status === 200, 'Section 6 Published', `Status: ${publishRes.status}`);
  const publishData = await publishRes.json();
  const postPublishToken = publishData.newConcurrencyToken;

  // Verify public GET / immediately shows the published heading
  const pubAfterPublishRes = await fetch(`${BASE_URL}/`);
  const pubAfterPublishHtml = unescapeHtml(await pubAfterPublishRes.text());
  assert(pubAfterPublishHtml.includes(testDraftHeading), 'Public Site Shows Published Heading Post-Publish', 'Live public update confirmed');

  // 2.5 Rollback / Restore pristine baseline
  log('Restoring Section 6 pristine baseline...');
  const restoreDraftRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: postPublishToken,
      heading: initialSec6.published_heading,
      isVisible: 1
    })
  });
  const restoreDraftData = await restoreDraftRes.json();
  const restorePublishRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: restoreDraftData.newConcurrencyToken,
      reason: 'QA Test Restore Pristine Baseline'
    })
  });
  assert(restorePublishRes.status === 200, 'Section 6 Restored Baseline', 'Baseline published heading restored');
  const restoredHomeHtml = unescapeHtml(await (await fetch(`${BASE_URL}/`)).text());
  assert(!restoredHomeHtml.includes(testDraftHeading), 'Test Draft Cleanly Removed', 'No residual test string on live public homepage');
  assert(restoredHomeHtml.includes(initialSec6.published_heading), 'Pristine Heading Restored', `Restored heading: "${initialSec6.published_heading}"`);

  // -------------------------------------------------------------------------
  // TEST 3: Visibility Toggle on stats_counter
  // -------------------------------------------------------------------------
  log('\n--- TEST 3: Visibility Toggle on stats_counter ---');
  const sec6Current = db.prepare('SELECT * FROM page_sections WHERE id = 6').get();
  
  // 3.1 Hide Section 6 via PATCH & Publish
  const hidePatchRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: sec6Current.concurrency_token,
      heading: sec6Current.published_heading,
      isVisible: 0
    })
  });
  const hidePatchData = await hidePatchRes.json();
  assert(hidePatchData.success === true, 'Section 6 Draft Set to Hidden (isVisible = 0)', 'Draft visibility toggled to 0');

  const hidePublishRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: hidePatchData.newConcurrencyToken,
      reason: 'QA Test Hide Section 6'
    })
  });
  assert(hidePublishRes.status === 200, 'Hidden State Published', 'published_is_visible promoted to 0');

  // Verify public GET / does NOT render the stats counter
  const hiddenHomeHtml = unescapeHtml(await (await fetch(`${BASE_URL}/`)).text());
  const hasHiddenStatsHeading = hiddenHomeHtml.includes('<span>MEASURED IMPACT</span>') || hiddenHomeHtml.includes('Numbers That Reflect Our Commitment</h2>');
  assert(!hasHiddenStatsHeading, 'Section 6 Hidden on Public Homepage', 'Stats counter completely omitted from public DOM when published_is_visible = 0');

  // 3.2 Restore Visibility to 1
  const sec6Hidden = db.prepare('SELECT * FROM page_sections WHERE id = 6').get();
  const unhidePatchRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: sec6Hidden.concurrency_token,
      heading: sec6Current.published_heading,
      isVisible: 1
    })
  });
  const unhidePatchData = await unhidePatchRes.json();
  const unhidePublishRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: unhidePatchData.newConcurrencyToken,
      reason: 'QA Test Unhide Section 6'
    })
  });
  assert(unhidePublishRes.status === 200, 'Visibility Restored to 1', 'published_is_visible promoted back to 1');
  const restoredVisibleHtml = unescapeHtml(await (await fetch(`${BASE_URL}/`)).text());
  assert(restoredVisibleHtml.includes('<span>MEASURED IMPACT</span>'), 'Section 6 Re-Appears After Visibility Restored', 'Stats counter rendered cleanly in DOM');

  // -------------------------------------------------------------------------
  // TEST 4: All 7 Homepage Sections Dynamic Verification
  // -------------------------------------------------------------------------
  log('\n--- TEST 4: All 7 Homepage Sections Dynamic Verification ---');
  const allHomeSections = db.prepare(`
    SELECT ps.section_key, ps.published_heading, ps.published_badge_text
    FROM page_sections ps
    JOIN pages p ON ps.page_id = p.id
    WHERE p.slug = '/' AND ps.published_is_visible = 1
    ORDER BY ps.published_display_order ASC
  `).all();
  assert(allHomeSections.length === 7, 'All 7 Homepage Sections in DB', `Found ${allHomeSections.length} sections`);

  const currentHomeHtml = unescapeHtml(await (await fetch(`${BASE_URL}/`)).text());
  for (const s of allHomeSections) {
    const headingPresent = currentHomeHtml.includes(s.published_heading);
    assert(headingPresent, `Section [${s.section_key}] Rendered`, `Heading "${s.published_heading}" verified in homepage HTML`);
  }

  log('\n======================================================================');
  log('🎉 VERDICT: ALL HOMEPAGE SECTION 6 & 7-SECTION AUDIT TESTS PASSED 100%');
  log('======================================================================');

  fs.writeFileSync(LOG_FILE, logLines.join('\n'), 'utf8');
  console.log(`Saved execution log to: ${LOG_FILE}`);
}

run().catch((err) => {
  log(`\n❌ VERIFICATION SUITE FAILED: ${err.message}`);
  fs.writeFileSync(LOG_FILE, logLines.join('\n'), 'utf8');
  process.exit(1);
});
