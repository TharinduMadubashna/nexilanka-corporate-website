import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
const db = new Database(dbPath);

console.log('====================================================');
console.log('1. DIRECT SQL STATUS DISTRIBUTION QUERY');
console.log('====================================================');

const countsByStatus = db.prepare(`
  SELECT status, count(*) as count 
  FROM contact_inquiries 
  GROUP BY status
`).all();
console.log('SQL GROUP BY status result:');
console.table(countsByStatus);

const totalCount = db.prepare('SELECT count(*) as total FROM contact_inquiries').get();
console.log('Total inquiries in database:', totalCount);

console.log('\n====================================================');
console.log('2. INSPECT DISTINCT STATUS VALUES');
console.log('====================================================');
const samples = db.prepare('SELECT id, full_name, email, status, created_at FROM contact_inquiries LIMIT 10').all();
console.log('Sample 10 inquiries:');
console.table(samples);

console.log('\n====================================================');
console.log('3. TEST GET /api/admin/inquiries METRICS DIRECTLY');
console.log('====================================================');

async function testApi() {
  const loginRes = await fetch('http://localhost:3001/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const sessionToken = setCookie.split('nexilanka_admin_session=')[1]?.split(';')[0];

  const inqRes = await fetch('http://localhost:3001/api/admin/inquiries?page=1&limit=20', {
    headers: { Cookie: `nexilanka_admin_session=${sessionToken}` },
  });
  const inqData = await inqRes.json();
  console.log('API metrics object:', inqData.metrics);
  console.log('API pagination object:', inqData.pagination);
  console.log('API total returned:', inqData.total);
}

testApi().catch(console.error);
