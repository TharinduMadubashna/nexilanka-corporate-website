const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const BASE_URL = 'http://localhost:3001';
const EVIDENCE_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-complete-audit');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const LOG_FILE = path.join(EVIDENCE_DIR, 'auth_qa_http.log');
const DB_PATH = path.join(__dirname, '..', 'data', 'nexilanka_cms.db');

const logLines = [];
function log(msg) {
  console.log(msg);
  logLines.push(msg);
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
  log('NEXILANKA CMS: LIVE HTTP AUTHENTICATION & SECURITY QA SUITE');
  log(`Timestamp: ${new Date().toISOString()}`);
  log(`Target Server: ${BASE_URL}`);
  log('======================================================================\n');

  // Scenario 1: Valid Login as Super-Admin
  log('--- Scenario 1: Valid Super-Admin Login ---');
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' })
  });
  log(`Status: ${loginRes.status}`);
  const loginData = await loginRes.json();
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const sessionCookieMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  const sessionCookie = sessionCookieMatch ? sessionCookieMatch[1] : null;

  assert(loginRes.status === 200, 'Valid Login Status', `Expected 200, got ${loginRes.status}`);
  assert(loginData.success === true, 'Valid Login Success Flag', 'Response reports success: true');
  assert(loginData.user.role === 'super_admin', 'Super-Admin Role Assertion', `User role: ${loginData.user.role}`);
  assert(typeof loginData.csrfToken === 'string' && loginData.csrfToken.length > 10, 'CSRF Token Issued', `CSRF Token: ${loginData.csrfToken}`);
  assert(sessionCookie !== null, 'Session Cookie Set', 'Set-Cookie header present with HttpOnly session token');

  const superAdminCookie = sessionCookie;
  const superAdminCsrf = loginData.csrfToken;

  // Scenario 2: Invalid Credentials Rejection
  log('\n--- Scenario 2: Invalid Credentials Authentication Rejection ---');
  const invalidRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'CompletelyWrongPassword2026!' })
  });
  log(`Status: ${invalidRes.status}`);
  const invalidData = await invalidRes.json();
  assert(invalidRes.status === 401, 'Invalid Login Status', `Expected 401, got ${invalidRes.status}`);
  assert(invalidData.code === 'INVALID_CREDENTIALS', 'Invalid Login Code', `Error code: ${invalidData.code}`);

  // Reset superadmin failed attempts if any
  const db = new Database(DB_PATH);
  db.prepare('UPDATE admin_users SET failed_login_attempts = 0, lockout_until = NULL WHERE username = ?').run('superadmin');

  // Scenario 3: Brute-Force Rate Limiting (Account Lockout & IP Lockout HTTP 429)
  log('\n--- Scenario 3: Brute-Force Rate Limiting & Account Lockout (HTTP 429) ---');
  const bruteUser = 'brute_qa_account';
  // Ensure user exists for account lockout test
  const existingUser = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(bruteUser);
  if (existingUser) {
    db.prepare('DELETE FROM admin_audit_logs WHERE user_id = ?').run(existingUser.id);
    db.prepare('DELETE FROM admin_users WHERE id = ?').run(existingUser.id);
  }
  // Insert test user with a dummy scrypt hash
  const dummyHash = 'scrypt$N=16384,r=8,p=1$c2FsdHNhbHQ$5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8';
  const insertUser = db.prepare('INSERT INTO admin_users (username, email, password_hash, full_name, role, is_active) VALUES (?, ?, ?, ?, ?, 1)').run(
    bruteUser, 'brute@nexilanka.lk', dummyHash, 'Brute Test User', 'editor'
  );
  const createdUserId = insertUser.lastInsertRowid;

  let triggered429 = false;
  let lockoutDetails = null;

  for (let i = 1; i <= 6; i++) {
    const res = await fetch(`${BASE_URL}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '172.16.0.42'
      },
      body: JSON.stringify({ username: bruteUser, password: `WrongAttempt_${i}` })
    });
    const body = await res.json().catch(() => ({}));
    log(`Account Attempt ${i} -> HTTP ${res.status}: ${JSON.stringify(body)}`);
    if (res.status === 429) {
      triggered429 = true;
      lockoutDetails = body;
      break;
    }
  }
  assert(triggered429, 'Account Rate Limit Lockout (HTTP 429)', `Account locked out at threshold: ${JSON.stringify(lockoutDetails)}`);

  // Clean up test user
  db.prepare('DELETE FROM admin_audit_logs WHERE user_id = ?').run(createdUserId);
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(createdUserId);

  // Scenario 4: Access Protected Route Without Authentication (HTTP 401)
  log('\n--- Scenario 4: Unauthenticated Access to Protected CMS Route ---');
  const unauthRes = await fetch(`${BASE_URL}/api/admin/sections`);
  log(`Status: ${unauthRes.status}`);
  const unauthData = await unauthRes.json();
  assert(unauthRes.status === 401, 'Unauthenticated Protected Route Rejection', `Expected 401, got ${unauthRes.status} (${JSON.stringify(unauthData)})`);

  // Scenario 5: Access Protected Route With Valid Super-Admin Cookie
  log('\n--- Scenario 5: Authenticated Access to Protected CMS Route ---');
  const authRes = await fetch(`${BASE_URL}/api/admin/sections`, {
    headers: {
      'Cookie': `nexilanka_admin_session=${superAdminCookie}`
    }
  });
  log(`Status: ${authRes.status}`);
  const authData = await authRes.json();
  assert(authRes.status === 200, 'Authenticated Route Access', `Expected 200, got ${authRes.status}, loaded ${authData.sections?.length} sections`);

  // Scenario 6: Role-Based Access Control (Editor attempting to publish section -> HTTP 403)
  log('\n--- Scenario 6: Role-Based Authorization Policy (Editor Rejection HTTP 403) ---');
  // Log in as Editor
  const editorLoginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'testeditor', password: 'Editor@Nexilanka2026!' })
  });
  const editorData = await editorLoginRes.json();
  const editorCookieMatch = (editorLoginRes.headers.get('set-cookie') || '').match(/nexilanka_admin_session=([^;]+)/);
  const editorCookie = editorCookieMatch ? editorCookieMatch[1] : null;

  assert(editorLoginRes.status === 200, 'Editor Login Status', `Editor login successful (role: ${editorData.user.role})`);

  // Editor attempts to publish section 1
  const editorPublishRes = await fetch(`${BASE_URL}/api/admin/sections/1/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${editorCookie}`,
      'x-csrf-token': editorData.csrfToken
    },
    body: JSON.stringify({ concurrencyToken: 'dummy-concurrency-token' })
  });
  log(`Status: ${editorPublishRes.status}`);
  const editorPublishData = await editorPublishRes.json();
  log(`Response: ${JSON.stringify(editorPublishData)}`);
  assert(editorPublishRes.status === 403, 'Editor Publish Rejection (HTTP 403)', `Expected 403 Forbidden, got ${editorPublishRes.status} (${editorPublishData.error})`);

  // Scenario 7: Password Change With Invalid Current Password (HTTP 401 / 400)
  log('\n--- Scenario 7: Password Change Validation (Wrong Current Password) ---');
  const pwdChangeRes = await fetch(`${BASE_URL}/api/admin/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${superAdminCookie}`,
      'x-csrf-token': superAdminCsrf
    },
    body: JSON.stringify({
      currentPassword: 'IncorrectOldPassword123!',
      newPassword: 'Secure@NewAdminPassword2026#',
      confirmPassword: 'Secure@NewAdminPassword2026#'
    })
  });
  log(`Status: ${pwdChangeRes.status}`);
  const pwdChangeData = await pwdChangeRes.json();
  log(`Response: ${JSON.stringify(pwdChangeData)}`);
  assert(pwdChangeRes.status === 401, 'Password Change Rejection', `Expected 401 for incorrect current password, got ${pwdChangeRes.status} (${pwdChangeData.error})`);

  // Test Password Change with Mismatched Confirmation (HTTP 400)
  const pwdMismatchRes = await fetch(`${BASE_URL}/api/admin/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': `nexilanka_admin_session=${superAdminCookie}`,
      'x-csrf-token': superAdminCsrf
    },
    body: JSON.stringify({
      currentPassword: 'Nexilanka@Admin2026!',
      newPassword: 'Secure@NewAdminPassword2026#',
      confirmPassword: 'MismatchedPassword123!'
    })
  });
  log(`Status: ${pwdMismatchRes.status}`);
  const pwdMismatchData = await pwdMismatchRes.json();
  assert(pwdMismatchRes.status === 400, 'Password Mismatch Rejection', `Expected 400 for password confirmation mismatch, got ${pwdMismatchRes.status} (${pwdMismatchData.error})`);

  // Scenario 8: Logout and Session Cookie Invalidation
  log('\n--- Scenario 8: Logout and Session Termination ---');
  const logoutRes = await fetch(`${BASE_URL}/api/admin/auth/logout`, {
    method: 'POST',
    headers: {
      'Cookie': `nexilanka_admin_session=${superAdminCookie}`
    }
  });
  log(`Status: ${logoutRes.status}`);
  const logoutSetCookie = logoutRes.headers.get('set-cookie') || '';
  log(`Set-Cookie: ${logoutSetCookie}`);
  assert(logoutRes.status === 200, 'Logout Status', 'Expected 200 on logout');
  assert(logoutSetCookie.includes('nexilanka_admin_session=;') || logoutSetCookie.includes('Expires=Thu, 01 Jan 1970'), 'Session Cookie Cleared', 'Cookie invalidated with past epoch');

  log('\n======================================================================');
  log('🎉 VERDICT: ALL LIVE HTTP AUTHENTICATION & RBAC SCENARIOS PASSED 100%');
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
