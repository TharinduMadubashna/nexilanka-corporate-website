import { sqlite } from '../src/lib/db/client';
import { createSessionToken, generateCsrfToken } from '../src/lib/auth/session';

async function test() {
  const superAdmin = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'super_admin' LIMIT 1").get() as any;
  const csrf = generateCsrfToken();
  const sessionResult = await createSessionToken({
    id: superAdmin.id,
    username: superAdmin.username,
    email: superAdmin.email,
    fullName: superAdmin.full_name,
    role: superAdmin.role,
    tokenVersion: superAdmin.token_version,
    mustChangePassword: superAdmin.must_change_password,
  }, csrf);

  const res = await fetch('http://localhost:3001/api/admin/portfolio', {
    headers: {
      'Cookie': `nexilanka_admin_session=${sessionResult.token}`,
      'X-CSRF-Token': csrf,
    }
  });
  console.log('Status:', res.status);
  console.log('Body:', await res.text());
}
test().catch(console.error);
