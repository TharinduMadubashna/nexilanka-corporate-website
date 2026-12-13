const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

async function run() {
  const loginRes = await fetch('http://localhost:3002/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' })
  });
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const sessionMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  const csrfMatch = setCookie.match(/nexilanka_admin_csrf=([^;]+)/);
  const sessionToken = sessionMatch ? sessionMatch[1] : '';
  const csrfToken = csrfMatch ? csrfMatch[1] : '';

  const logoPath = path.resolve(__dirname, '../public/assets/nexilanka-logo.png');
  const validPng = fs.readFileSync(logoPath);
  const boundary = '----WebKitFormBoundary' + crypto.randomBytes(8).toString('hex');
  const formBody = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="manual_test.png"\r\nContent-Type: image/png\r\n\r\n`),
    validPng,
    Buffer.from(`\r\n--${boundary}--\r\n`)
  ]);

  const upRes = await fetch('http://localhost:3002/api/admin/media/upload', {
    method: 'POST',
    headers: {
      Cookie: `nexilanka_admin_session=${sessionToken}; nexilanka_admin_csrf=${csrfToken}`,
      'x-csrf-token': csrfToken,
      'Content-Type': `multipart/form-data; boundary=${boundary}`
    },
    body: formBody
  });
  const upData = await upRes.json();
  console.log('Upload Result:', upData);

  const getRes = await fetch(`http://localhost:3002${upData.file_path}`);
  console.log('Fetch Result Status:', getRes.status);
  console.log('File path on disk exists:', fs.existsSync(path.resolve(__dirname, '..', 'public', upData.file_path.replace(/^\//, ''))));
  console.log('File in standalone public exists:', fs.existsSync(path.resolve(__dirname, '..', '.next/standalone/public', upData.file_path.replace(/^\//, ''))));
}

run().catch(console.error);
