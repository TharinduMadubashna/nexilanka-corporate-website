const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));

const BASE_URL = 'http://localhost:3001';
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');

async function testApiFlow() {
  const db = new Database(DB_PATH, { readonly: true });
  
  // 1. Login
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
  console.log('Login successful. sessionCookie present:', !!sessionCookie, 'csrfToken:', csrfToken);

  // 2. Read Section 6
  let sec6 = db.prepare('SELECT * FROM page_sections WHERE id = 6').get();
  console.log('Initial Section 6 token:', sec6.concurrency_token);
  console.log('Initial Section 6 published_is_visible:', sec6.published_is_visible);

  // 3. Update Draft to Hidden
  const patchRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: sec6.concurrency_token,
      heading: sec6.draft_heading,
      isVisible: 0
    })
  });
  const patchData = await patchRes.json();
  console.log('Patch result:', patchData);
  const tokenAfterPatch = patchData.newConcurrencyToken;

  // 4. Check Public Homepage (should still show published stats)
  const pubRes = await fetch(`${BASE_URL}/`);
  const pubText = await pubRes.text();
  console.log('Public homepage has MEASURED IMPACT while draft is hidden?:', pubText.includes('MEASURED IMPACT'));

  // 5. Get Preview Cookie
  const prevRes = await fetch(`${BASE_URL}/api/admin/preview`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({ slug: '/' })
  });
  const prevData = await prevRes.json();
  const prevCookieHeader = prevRes.headers.get('set-cookie') || '';
  const prevTokenMatch = prevCookieHeader.match(/nexilanka_preview_session=([^;]+)/);
  const previewCookie = prevTokenMatch ? prevTokenMatch[1] : null;
  console.log('Preview token obtained:', !!previewCookie);

  // 6. Check Preview Homepage (should NOT show stats because draft is hidden)
  const prevPageRes = await fetch(`${BASE_URL}/`, {
    headers: { 'Cookie': `nexilanka_preview_session=${previewCookie}` }
  });
  const prevPageText = await prevPageRes.text();
  console.log('Preview homepage has MEASURED IMPACT when draft is hidden?:', prevPageText.includes('MEASURED IMPACT'));

  // 7. Publish Hidden Draft
  const pubActionRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({ concurrencyToken: tokenAfterPatch, reason: 'QA Test Visibility Hide' })
  });
  const pubActionData = await pubActionRes.json();
  console.log('Publish action result:', pubActionData);
  const tokenAfterPublish = pubActionData.newConcurrencyToken;

  // 8. Check Public Homepage (should NOT show stats because published is hidden)
  const pubRes2 = await fetch(`${BASE_URL}/`);
  const pubText2 = await pubRes2.text();
  console.log('Public homepage has MEASURED IMPACT after publishing hidden draft?:', pubText2.includes('MEASURED IMPACT'));

  // 9. Restore Baseline: Update to Visible and Publish
  const restorePatchRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: tokenAfterPublish,
      heading: sec6.published_heading,
      isVisible: 1
    })
  });
  const restorePatchData = await restorePatchRes.json();
  console.log('Restore patch result:', restorePatchData);

  const restorePubRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: restorePatchData.newConcurrencyToken,
      reason: 'QA Test Restore Baseline'
    })
  });
  const restorePubData = await restorePubRes.json();
  console.log('Restore publish result:', restorePubData);

  // 10. Check Public Homepage Restored
  const pubRes3 = await fetch(`${BASE_URL}/`);
  const pubText3 = await pubRes3.text();
  console.log('Public homepage has MEASURED IMPACT after restore?:', pubText3.includes('MEASURED IMPACT'));
}

testApiFlow().catch(console.error);
