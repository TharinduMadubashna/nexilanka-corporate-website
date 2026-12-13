const path = require('path');
const Database = require(path.join(__dirname, '..', 'node_modules', 'better-sqlite3'));

const BASE_URL = 'http://localhost:3001';
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');

async function testHide() {
  const db = new Database(DB_PATH, { readonly: true });
  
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
  console.log('Current token:', sec6.concurrency_token);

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
  console.log('Patch data:', patchData);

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
  console.log('Pub data:', pubData);

  // 3. Fetch public page
  const pageRes = await fetch(`${BASE_URL}/`);
  const pageHtml = await pageRes.text();
  console.log('Page includes MEASURED IMPACT?:', pageHtml.includes('MEASURED IMPACT'));
  console.log('Page includes Numbers That Reflect...?:', pageHtml.includes('Numbers That Reflect Our Commitment'));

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

testHide().catch(console.error);
