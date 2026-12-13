const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const BASE_URL = 'http://localhost:3001';
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');
const EVIDENCE_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-complete-audit');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const LOG_FILE = path.join(EVIDENCE_DIR, 'def01_def03_verification.log');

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
  log('NEXILANKA CMS: DEF-01 & DEF-03 INDEPENDENT QA VERIFICATION SUITE');
  log(`Timestamp: ${new Date().toISOString()}`);
  log(`Target Server: ${BASE_URL}`);
  log('======================================================================\n');

  const db = new Database(DB_PATH, { readonly: false });

  // -------------------------------------------------------------------------
  // TEST 2: All 8 Public Routes Return HTTP 200 and Non-Empty HTML
  // -------------------------------------------------------------------------
  log('--- TEST 2: All 8 Public Routes HTTP 200 Verification ---');
  const routes = [
    '/',
    '/about',
    '/services',
    '/portfolio',
    '/products',
    '/insights',
    '/careers',
    '/contact'
  ];

  for (const r of routes) {
    const res = await fetch(`${BASE_URL}${r}`);
    const html = await res.text();
    assert(res.status === 200, `Route ${r} HTTP 200`, `Status: ${res.status}, Body length: ${html.length} bytes`);
    assert(html.length > 5000, `Route ${r} Payload`, `Body contains complete HTML structure (${html.length} bytes)`);
  }

  // -------------------------------------------------------------------------
  // TEST 3: CMS Text Appears on Inner Pages (Core DEF-01 Verification)
  // -------------------------------------------------------------------------
  log('\n--- TEST 3: CMS Database Headings Appear on 7 Inner Pages (DEF-01) ---');
  const sections = db.prepare(`
    SELECT ps.id, ps.section_key, ps.published_heading, p.slug 
    FROM page_sections ps 
    JOIN pages p ON p.id = ps.page_id 
    WHERE p.slug != '/'
    ORDER BY p.slug, ps.published_display_order
  `).all();

  log(`Auditing ${sections.length} sections across 7 inner pages:\n`);

  // Group by slug
  const pageMap = new Map();
  for (const s of sections) {
    if (!pageMap.has(s.slug)) pageMap.set(s.slug, []);
    pageMap.get(s.slug).push(s);
  }

  for (const [slug, secList] of pageMap.entries()) {
    log(`>>> Testing Page: ${slug} (${secList.length} sections)`);
    const res = await fetch(`${BASE_URL}${slug}`);
    const rawHtml = await res.text();
    const html = unescapeHtml(rawHtml);

    for (const sec of secList) {
      const heading = sec.published_heading;
      const found = html.includes(heading);
      log(`   Section [${sec.section_key}]: "${heading}" -> Present in HTML: ${found}`);
      assert(found, `DEF-01 Dynamic CMS Rendering: ${slug} [${sec.section_key}]`, `Heading "${heading}" rendered from DB`);
    }
  }

  // -------------------------------------------------------------------------
  // TEST 4: Draft/Published Isolation on Inner Pages (/about)
  // -------------------------------------------------------------------------
  log('\n--- TEST 4: Draft/Published Isolation on Inner Page (/about) ---');
  // 1. Authenticate as Super-Admin
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' })
  });
  const loginData = await loginRes.json();
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const tokenMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  const sessionCookie = tokenMatch ? tokenMatch[1] : null;
  const csrfToken = loginData.csrfToken;
  assert(sessionCookie !== null, 'Admin Authenticated', 'Obtained session cookie and CSRF token');

  // 2. Query about_intro section
  const aboutIntro = db.prepare("SELECT * FROM page_sections WHERE section_key = 'about_intro'").get();
  log(`Target Section: ID ${aboutIntro.id}, Key: ${aboutIntro.section_key}`);
  const originalHeading = aboutIntro.published_heading;
  const currentToken = aboutIntro.concurrency_token;
  log(`Original Published Heading: "${originalHeading}"`);

  // 3. Update Draft Heading via PUT /api/admin/sections/[id]
  const testDraftHeading = `Empowering Sri Lankan & Global Enterprises [DRAFT QA ${Date.now()}]`;
  log(`Updating draft heading to: "${testDraftHeading}"`);

  const updateRes = await fetch(`${BASE_URL}/api/admin/sections/${aboutIntro.id}`, {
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
  const updateData = await updateRes.json();
  assert(updateRes.status === 200, 'Draft Heading Updated', `HTTP 200, new token: ${updateData.newConcurrencyToken}`);
  const rotatedToken1 = updateData.newConcurrencyToken;

  // 4. Fetch /about publicly and verify draft NOT leaked
  const aboutPublic1 = await fetch(`${BASE_URL}/about`);
  const aboutHtml1 = unescapeHtml(await aboutPublic1.text());
  const draftLeaked = aboutHtml1.includes(testDraftHeading);
  const originalPresent = aboutHtml1.includes(originalHeading);

  log(`Public /about contains draft heading? ${draftLeaked}`);
  log(`Public /about contains original published heading? ${originalPresent}`);
  assert(!draftLeaked, 'Inner Page Draft Isolation', 'Public /about strictly DOES NOT show unapproved draft');
  assert(originalPresent, 'Inner Page Published Preservation', 'Public /about continues rendering published heading');

  // 5. Publish the Section via POST /api/admin/sections/[id]/publish
  const publishRes = await fetch(`${BASE_URL}/api/admin/sections/${aboutIntro.id}/publish`, {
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
  const publishData = await publishRes.json();
  assert(publishRes.status === 200, 'Published Section on Inner Page', `HTTP 200, Version: ${publishData.versionNumber}`);
  const rotatedToken2 = publishData.newConcurrencyToken;

  // 6. Fetch /about publicly and verify new heading appears
  const aboutPublic2 = await fetch(`${BASE_URL}/about`);
  const aboutHtml2 = unescapeHtml(await aboutPublic2.text());
  const newPublishedPresent = aboutHtml2.includes(testDraftHeading);
  log(`Public /about contains newly published heading? ${newPublishedPresent}`);
  assert(newPublishedPresent, 'Immediate Inner Page Publish Propagation', 'New heading immediately rendered publicly');

  // 7. Revert back to original heading
  const revertDraftRes = await fetch(`${BASE_URL}/api/admin/sections/${aboutIntro.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      heading: originalHeading,
      concurrencyToken: rotatedToken2
    })
  });
  const revertDraftData = await revertDraftRes.json();

  const revertPublishRes = await fetch(`${BASE_URL}/api/admin/sections/${aboutIntro.id}/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: revertDraftData.newConcurrencyToken
    })
  });
  assert(revertPublishRes.status === 200, 'Reverted and Published Baseline', 'Restored pristine heading');

  const aboutPublic3 = await fetch(`${BASE_URL}/about`);
  const aboutHtml3 = unescapeHtml(await aboutPublic3.text());
  assert(aboutHtml3.includes(originalHeading), 'Original Heading Verified Restored', 'Clean database state confirmed');
  assert(!aboutHtml3.includes(testDraftHeading), 'Test String Removed', 'No residual test artifacts on public site');

  // -------------------------------------------------------------------------
  // TEST 5: PreviewBanner DEF-03 Verification
  // -------------------------------------------------------------------------
  log('\n--- TEST 5: PreviewBanner DEF-03 Server-Side State Verification ---');
  // 1. Request preview token
  const previewRes = await fetch(`${BASE_URL}/api/admin/preview`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'x-csrf-token': csrfToken
    },
    body: JSON.stringify({ sectionId: 1 })
  });
  const previewData = await previewRes.json();
  const previewSetCookie = previewRes.headers.get('set-cookie') || '';
  const previewTokenMatch = previewSetCookie.match(/nexilanka_preview_session=([^;]+)/);
  const previewCookie = previewTokenMatch ? previewTokenMatch[1] : null;

  assert(previewRes.status === 200, 'Preview Token Generated', `Preview token: ${previewCookie?.slice(0, 20)}...`);

  // 2. GET /about WITH preview cookie
  const previewPageRes = await fetch(`${BASE_URL}/about`, {
    headers: {
      'Cookie': `nexilanka_preview_session=${previewCookie}`
    }
  });
  const previewPageHtml = await previewPageRes.text();
  const hasPreviewBanner = previewPageHtml.includes('Preview Mode') || 
                           previewPageHtml.includes('Exit Preview') || 
                           previewPageHtml.includes('bg-amber-500') ||
                           previewPageHtml.includes('preview-banner');

  log(`GET /about WITH preview cookie: Preview banner markup present? ${hasPreviewBanner}`);
  assert(hasPreviewBanner, 'DEF-03 Preview Banner Visible in Preview Mode', 'Preview banner rendered server-side via cookies()');

  // 3. GET /about WITHOUT preview cookie
  const normalPageRes = await fetch(`${BASE_URL}/about`);
  const normalPageHtml = await normalPageRes.text();
  const normalHasBanner = normalPageHtml.includes('Exit Preview') || normalPageHtml.includes('preview-banner');

  log(`GET /about WITHOUT preview cookie: Preview banner markup present? ${normalHasBanner}`);
  assert(!normalHasBanner, 'DEF-03 Preview Banner Hidden in Public Mode', 'Preview banner strictly absent for standard public visitors');

  // 4. Exit preview via GET API (redirects & clears cookie)
  const exitRes = await fetch(`${BASE_URL}/api/admin/preview/exit?redirect=/about`, {
    method: 'GET',
    redirect: 'manual',
    headers: {
      'Cookie': `nexilanka_preview_session=${previewCookie}`
    }
  });
  const exitSetCookie = exitRes.headers.get('set-cookie') || '';
  log(`Exit Preview Status: ${exitRes.status}, Set-Cookie: ${exitSetCookie}`);
  assert(exitRes.status === 307 || exitRes.status === 302 || exitRes.status === 200, 'Exit Preview API Response', `Status: ${exitRes.status}`);
  assert(exitSetCookie.includes('nexilanka_preview_session=;') || exitSetCookie.includes('Max-Age=0') || exitSetCookie.includes('Expires=Thu, 01 Jan 1970'), 'Preview Cookie Cleared', 'Cookie cleared with Max-Age=0 / expired epoch');

  log('\n======================================================================');
  log('🎉 VERDICT: ALL DEF-01 & DEF-03 VERIFICATION TESTS PASSED 100%');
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
