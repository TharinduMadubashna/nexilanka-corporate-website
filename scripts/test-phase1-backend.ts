/**
 * SPRINT 4.5 PHASE 1 — INDEPENDENT QA EMPIRICAL VERIFICATION SUITE
 * Validates TASK-4.5-01, TASK-4.5-05, TASK-4.5-07, and TASK-4.5-09
 */

export {};

const http = require('http');
const db = require('better-sqlite3')('data/nexilanka_cms.db');

const BASE_URL = 'http://localhost:3001';

interface TestResult {
  id: string;
  name: string;
  task: string;
  status: 'PASS' | 'FAIL';
  details: string;
  evidence?: any;
}

const results: TestResult[] = [];

function request(options: any, postData?: any): Promise<{ statusCode: number; headers: any; body: any }> {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res: any) => {
      let data = '';
      res.on('data', (chunk: any) => (data += chunk));
      res.on('end', () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch {}
        resolve({ statusCode: res.statusCode, headers: res.headers, body: parsed });
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function loginUser(username: string, password: string): Promise<{ cookie: string; csrfToken: string }> {
  const res = await request(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/admin/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { username, password }
  );

  if (res.statusCode !== 200 || !res.body.success) {
    throw new Error(`Login failed for ${username}: status ${res.statusCode}, body: ${JSON.stringify(res.body)}`);
  }

  const setCookie = res.headers['set-cookie'];
  const cookieStr = Array.isArray(setCookie) ? setCookie[0].split(';')[0] : (setCookie || '').split(';')[0];
  const csrfToken = res.body.csrfToken;
  return { cookie: cookieStr, csrfToken };
}

async function runTestSuite() {
  console.log('===============================================================');
  console.log('   SPRINT 4.5 PHASE 1 — QA INDEPENDENT VERIFICATION EXECUTION  ');
  console.log('===============================================================\n');

  // =========================================================================
  // SUITE 1: TASK-4.5-09 — Rate Limiter 10th Attempt Alignment (DEF-002)
  // =========================================================================
  console.log('--- SUITE 1: TASK-4.5-09 (Rate Limiter 10th Attempt Lockout) ---');
  const testIp = `192.168.200.${Math.floor(Math.random() * 200) + 10}`;
  let attemptsLog: any[] = [];
  let attempt10Code = 0;
  let attempt11Code = 0;

  for (let i = 1; i <= 12; i++) {
    const res = await request(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/admin/auth/login',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': testIp,
        },
      },
      { username: `ghost_user_${Date.now()}`, password: 'WrongPassword123!' }
    );
    attemptsLog.push({ attempt: i, status: res.statusCode, body: res.body });
    if (i === 10) attempt10Code = res.statusCode;
    if (i === 11) attempt11Code = res.statusCode;
  }

  const passTask09 =
    attemptsLog.slice(0, 9).every((a) => a.status === 401) &&
    attempt10Code === 429 &&
    attempt11Code === 429 &&
    attemptsLog[9].body.lockoutRemainingMinutes > 0;

  results.push({
    id: 'TC-RATE-01',
    name: 'Rate Limiter 10th Attempt Lockout Alignment (DEF-002)',
    task: 'TASK-4.5-09',
    status: passTask09 ? 'PASS' : 'FAIL',
    details: `Attempts 1-9 returned HTTP 401, Attempt 10 returned HTTP ${attempt10Code} (Expected 429), Attempt 11 returned HTTP ${attempt11Code} (Expected 429)`,
    evidence: attemptsLog.slice(8, 12),
  });
  console.log(`[${passTask09 ? 'PASS' : 'FAIL'}] TC-RATE-01: Attempt 10 returned ${attempt10Code}, Attempt 11 returned ${attempt11Code}`);

  // =========================================================================
  // SUITE 2: TASK-4.5-05 — Stats Counter JSON Validator & Parser (DEF-04)
  // =========================================================================
  console.log('\n--- SUITE 2: TASK-4.5-05 (Stats Counter JSON Validator & Parser) ---');
  const { validateAndParseStatsCounter, DEFAULT_STATS_COUNTER_METRICS } = require('../src/lib/cms/statsValidator');

  // Case 1: Empty input returns defaults
  const defaultParsed = validateAndParseStatsCounter(null);
  const passVal1 = Array.isArray(defaultParsed) && defaultParsed.length === 4;

  // Case 2: Valid custom JSON
  const validJson = JSON.stringify([
    { id: 'm1', label: 'Client Retention', value: '99.4%', subtext: 'Enterprise SLA', colorTheme: 'blue' },
    { id: 'm2', label: 'Cloud Uptime', value: '99.99%', subtext: 'High Availability', colorTheme: 'orange' },
  ]);
  const parsedValid = validateAndParseStatsCounter(validJson);
  const passVal2 = parsedValid.length === 2 && parsedValid[0].value === '99.4%';

  // Case 3: Malformed JSON throws error
  let passVal3 = false;
  try {
    validateAndParseStatsCounter('{ bad json ');
  } catch (err: any) {
    passVal3 = err.message.includes('MALFORMED_STATS_JSON');
  }

  // Case 4: Array > 4 items rejected
  let passVal4 = false;
  try {
    const tooMany = [1, 2, 3, 4, 5].map((i) => ({ label: `L${i}`, value: `V${i}` }));
    validateAndParseStatsCounter(JSON.stringify(tooMany));
  } catch (err: any) {
    passVal4 = err.message.includes('INVALID_STATS_COUNT');
  }

  // Case 5: Anti-XSS sanitization
  const xssJson = JSON.stringify([
    { id: 'x1', label: '<script>alert("xss")</script>Secure Metric', value: '100%<b>Bold</b>', subtext: 'Sub', colorTheme: 'blue' },
  ]);
  const parsedXss = validateAndParseStatsCounter(xssJson);
  const passVal5 = parsedXss[0].label === 'alert("xss")Secure Metric' && parsedXss[0].value === '100%Bold';

  const passTask05 = passVal1 && passVal2 && passVal3 && passVal4 && passVal5;
  results.push({
    id: 'TC-STAT-01',
    name: 'Stats Counter JSON Schema Validation & XSS Sanitization (DEF-04)',
    task: 'TASK-4.5-05',
    status: passTask05 ? 'PASS' : 'FAIL',
    details: `Default fallback: ${passVal1}, Custom parsing: ${passVal2}, Malformed catch: ${passVal3}, Count cap: ${passVal4}, XSS strip: ${passVal5}`,
    evidence: { parsedValid, parsedXss },
  });
  console.log(`[${passTask05 ? 'PASS' : 'FAIL'}] TC-STAT-01: Schema validation and XSS neutralization verified`);

  // =========================================================================
  // SUITE 3: TASK-4.5-01 — Site Settings DAL, APIs & Draft Isolation
  // =========================================================================
  console.log('\n--- SUITE 3: TASK-4.5-01 (Site Settings Engine & Dual-State APIs) ---');

  // 1. Public API read
  const pubRes = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/public/settings',
    method: 'GET',
  });
  const passPub1 = pubRes.statusCode === 200 && pubRes.body.success === true;
  const initialWhatsAppActive = pubRes.body.settings.whatsapp_widget_active;
  const passWhatsAppDisabled = initialWhatsAppActive === '0';

  // 2. Unauthenticated admin settings blocked
  const unauthRes = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/settings',
    method: 'GET',
  });
  const passUnauth = unauthRes.statusCode === 401;

  // 3. Super Admin login
  const superAdmin = await loginUser('superadmin', 'Nexilanka@Admin2026!');

  // 4. Authenticated admin settings read
  const authSettingsRes = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/settings',
    method: 'GET',
    headers: { Cookie: superAdmin.cookie },
  });
  const passAuthSettings = authSettingsRes.statusCode === 200 && Array.isArray(authSettingsRes.body.settings);

  // 5. Test Executive Condition: Reject activating WhatsApp with placeholder number
  const rejectWaRes = await request(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/admin/settings',
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdmin.cookie,
        'X-CSRF-Token': superAdmin.csrfToken,
      },
    },
    {
      settings: {
        whatsapp_widget_active: '1',
        whatsapp_number: '+94771234567',
      },
    }
  );
  const passWaReject =
    rejectWaRes.statusCode === 400 && rejectWaRes.body.code === 'WHATSAPP_ACTIVATION_REJECTED';

  // 6. Test Draft/Published Isolation
  const originalTagline = pubRes.body.settings.site_tagline;
  const testDraftTagline = `Engineering Modern Digital Excellence — Verified Probe ${Date.now()}`;

  // Patch draft tagline
  const patchRes = await request(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/admin/settings',
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdmin.cookie,
        'X-CSRF-Token': superAdmin.csrfToken,
      },
    },
    {
      settings: {
        site_tagline: testDraftTagline,
      },
    }
  );
  const passPatch = patchRes.statusCode === 200 && patchRes.body.updatedCount === 1;

  // Immediately query public endpoint: MUST STILL RETURN original tagline!
  const pubProbe1 = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/public/settings',
    method: 'GET',
  });
  const passIsolation = pubProbe1.body.settings.site_tagline === originalTagline;

  // 7. Test Discard Draft
  const discardRes = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/settings/discard',
    method: 'POST',
    headers: {
      Cookie: superAdmin.cookie,
      'X-CSRF-Token': superAdmin.csrfToken,
    },
  });
  const passDiscard = discardRes.statusCode === 200 && discardRes.body.success === true;

  // Verify draft restored in DB
  const checkRowAfterDiscard = db.prepare('SELECT draft_value, has_unpublished_changes FROM site_settings WHERE setting_key = ?').get('site_tagline');
  const passDiscardDb = checkRowAfterDiscard.draft_value === originalTagline && checkRowAfterDiscard.has_unpublished_changes === 0;

  // 8. Test Publish Workflow & Revision Snapshotting
  const finalPublishTagline = 'Engineering Modern Digital Excellence (Corporate Precision)';
  await request(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/admin/settings',
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdmin.cookie,
        'X-CSRF-Token': superAdmin.csrfToken,
      },
    },
    { settings: { site_tagline: finalPublishTagline } }
  );

  const prevRevCount = db.prepare("SELECT COUNT(*) as c FROM content_revisions WHERE entity_type = 'site_settings'").get().c;

  const publishRes = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/settings/publish',
    method: 'POST',
    headers: {
      Cookie: superAdmin.cookie,
      'X-CSRF-Token': superAdmin.csrfToken,
    },
  });
  const passPublish = publishRes.statusCode === 200 && publishRes.body.success === true;

  // Verify public endpoint updated
  const pubProbe2 = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/public/settings',
    method: 'GET',
  });
  const passPublishPublic = pubProbe2.body.settings.site_tagline === finalPublishTagline;

  // Verify revision snapshot in DB
  const newRevCount = db.prepare("SELECT COUNT(*) as c FROM content_revisions WHERE entity_type = 'site_settings'").get().c;
  const passRevisionCreated = newRevCount === prevRevCount + 1;

  const passTask01 =
    passPub1 &&
    passWhatsAppDisabled &&
    passUnauth &&
    passAuthSettings &&
    passWaReject &&
    passPatch &&
    passIsolation &&
    passDiscard &&
    passDiscardDb &&
    passPublish &&
    passPublishPublic &&
    passRevisionCreated;

  results.push({
    id: 'TC-SET-01',
    name: 'Site Settings Engine, Dual-State Isolation & WhatsApp Placeholder Guard',
    task: 'TASK-4.5-01',
    status: passTask01 ? 'PASS' : 'FAIL',
    details: `WhatsApp disabled: ${passWhatsAppDisabled}, WA placeholder rejected: ${passWaReject}, Draft isolation: ${passIsolation}, Discard: ${passDiscardDb}, Publish: ${passPublishPublic}, Revision snapshot: ${passRevisionCreated}`,
    evidence: {
      initialWhatsAppActive,
      originalTagline,
      publishedTagline: pubProbe2.body.settings.site_tagline,
      revisionCount: newRevCount,
    },
  });
  console.log(`[${passTask01 ? 'PASS' : 'FAIL'}] TC-SET-01: Site settings dual-state isolation, revision snapshotting and WhatsApp placeholder rejection verified`);

  // =========================================================================
  // SUITE 4: TASK-4.5-07 — Audit Log Service & Super Admin RBAC
  // =========================================================================
  console.log('\n--- SUITE 4: TASK-4.5-07 (Audit Log Service & Super Admin RBAC) ---');

  // 1. Unauthenticated request to /api/admin/audit
  const unauthAudit = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/audit',
    method: 'GET',
  });
  const passAuditUnauth = unauthAudit.statusCode === 401;

  // 2. Editor user login
  const editor = await loginUser('testeditor', 'Editor@Nexilanka2026!');

  // 3. Editor request to /api/admin/audit -> MUST RETURN 403 Forbidden!
  const editorAudit = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/audit',
    method: 'GET',
    headers: { Cookie: editor.cookie },
  });
  const passEditorBlocked = editorAudit.statusCode === 403;

  // 4. Super Admin request to /api/admin/audit -> MUST RETURN 200 OK
  const superAudit = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/audit?page=1&limit=10',
    method: 'GET',
    headers: { Cookie: superAdmin.cookie },
  });
  const passSuperAudit =
    superAudit.statusCode === 200 &&
    superAudit.body.success === true &&
    Array.isArray(superAudit.body.logs) &&
    superAudit.body.pagination.total > 0;

  // 5. Filter testing: actionType=PUBLISH
  const filterAudit = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/audit?actionType=PUBLISH&limit=5',
    method: 'GET',
    headers: { Cookie: superAdmin.cookie },
  });
  const passFilter =
    filterAudit.statusCode === 200 &&
    filterAudit.body.logs.every((l: any) => l.actionType === 'PUBLISH');

  // 6. Test Immutability / Method Guard: Non-GET requests return HTTP 405 Method Not Allowed
  const deleteAudit = await request({
    hostname: 'localhost',
    port: 3001,
    path: '/api/admin/audit?id=1',
    method: 'DELETE',
    headers: {
      Cookie: superAdmin.cookie,
      'X-CSRF-Token': superAdmin.csrfToken,
    },
  });
  const postAudit = await request(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/admin/audit',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdmin.cookie,
        'X-CSRF-Token': superAdmin.csrfToken,
      },
    },
    { action: 'DELETE_ALL' }
  );
  const passMethodGuard = deleteAudit.statusCode === 405 && postAudit.statusCode === 405;

  const passTask07 =
    passAuditUnauth && passEditorBlocked && passSuperAudit && passFilter && passMethodGuard;

  results.push({
    id: 'TC-AUD-01',
    name: 'Audit Log Super Admin RBAC & Immutability Enforcement',
    task: 'TASK-4.5-07',
    status: passTask07 ? 'PASS' : 'FAIL',
    details: `Unauth blocked (401): ${passAuditUnauth}, Editor blocked (403): ${passEditorBlocked}, Super Admin OK (200): ${passSuperAudit}, Filter accuracy: ${passFilter}, Mutation methods blocked (405): ${passMethodGuard}`,
    evidence: {
      editorStatus: editorAudit.statusCode,
      superAdminStatus: superAudit.statusCode,
      totalAuditLogs: superAudit.body.pagination?.total,
      deleteStatus: deleteAudit.statusCode,
      postStatus: postAudit.statusCode,
    },
  });
  console.log(`[${passTask07 ? 'PASS' : 'FAIL'}] TC-AUD-01: Super Admin RBAC (403 for Editor) and immutable method guard (405) verified`);

  // =========================================================================
  // SUMMARY REPORT
  // =========================================================================
  console.log('\n===============================================================');
  console.log('   PHASE 1 INDEPENDENT QA EXECUTION SUMMARY                    ');
  console.log('===============================================================');
  console.table(
    results.map((r) => ({
      Task: r.task,
      'Test ID': r.id,
      Name: r.name,
      Verdict: r.status,
    }))
  );

  const allPassed = results.every((r) => r.status === 'PASS');
  console.log(`\nFINAL PHASE 1 QA VERDICT: ${allPassed ? 'ALL TESTS PASSED (100%)' : 'FAILURES DETECTED'}`);

  // Write JSON report
  const fs = require('fs');
  fs.writeFileSync(
    'reports/evidence/sprint-4.5/phase1_qa_evidence.json',
    JSON.stringify({ timestamp: new Date().toISOString(), allPassed, results }, null, 2)
  );

  if (!allPassed) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal error during test suite execution:', err);
  process.exit(1);
});
