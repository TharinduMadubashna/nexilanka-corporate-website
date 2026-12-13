const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));

const BASE_URL = 'http://localhost:3001';
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');

async function check() {
  const db = new Database(DB_PATH, { readonly: false });
  
  // Login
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

  const sec6 = db.prepare('SELECT * FROM page_sections WHERE id = 6').get();

  // 1. Patch to isVisible: 0
  const patchRes = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: sec6.concurrency_token,
      heading: sec6.published_heading,
      isVisible: 0
    })
  });
  const patchData = await patchRes.json();

  // 2. Publish
  const pubRes = await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: patchData.newConcurrencyToken,
      reason: 'QA Test Visibility'
    })
  });
  const pubData = await pubRes.json();

  // 3. Fetch public page
  const html = await (await fetch(`${BASE_URL}/`)).text();
  const inDom = html.includes('<span>MEASURED IMPACT</span>') || html.includes('Numbers That Reflect Our Commitment</h2>');
  const inScript = html.includes('"badgeText":"MEASURED IMPACT"');
  console.log('When published_is_visible = 0:');
  console.log('  In DOM element (h2/span):', inDom);
  console.log('  In JSON/script payload:', inScript);

  // 4. Restore
  const sec6AfterPub = db.prepare('SELECT * FROM page_sections WHERE id = 6').get();
  const resPatch = await fetch(`${BASE_URL}/api/admin/sections/6`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: sec6AfterPub.concurrency_token,
      heading: sec6.published_heading,
      isVisible: 1
    })
  });
  const resPatchData = await resPatch.json();

  await fetch(`${BASE_URL}/api/admin/sections/6/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${sessionCookie}`,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      concurrencyToken: resPatchData.newConcurrencyToken,
      reason: 'QA Test Restore'
    })
  });
  console.log('Restored baseline successfully.');
}

check().catch(console.error);
