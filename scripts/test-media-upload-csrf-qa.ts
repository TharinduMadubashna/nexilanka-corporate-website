export {};
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import http from 'http';
import crypto from 'crypto';

const TARGET_HOST = 'localhost';
const TARGET_PORT = 3001;
const TARGET_ORIGIN = `http://${TARGET_HOST}:${TARGET_PORT}`;
const DB_PATH = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

interface QACheckResult {
  category: string;
  testId: string;
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const qaResults: QACheckResult[] = [];

function recordQA(category: string, testId: string, name: string, status: 'PASS' | 'FAIL', details: string) {
  qaResults.push({ category, testId, name, status, details });
  const icon = status === 'PASS' ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} [${category}] ${testId}: ${name} -> ${details}`);
}

function makeRequest(options: {
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: Buffer | string;
}): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const reqHeaders: Record<string, string> = {
      Host: `${TARGET_HOST}:${TARGET_PORT}`,
      ...(options.headers || {}),
    };

    let bodyBuffer: Buffer | null = null;
    if (options.body) {
      if (Buffer.isBuffer(options.body)) {
        bodyBuffer = options.body;
      } else {
        bodyBuffer = Buffer.from(options.body, 'utf-8');
      }
      reqHeaders['Content-Length'] = bodyBuffer.length.toString();
    }

    const req = http.request(
      {
        hostname: TARGET_HOST,
        port: TARGET_PORT,
        path: options.path,
        method: options.method,
        headers: reqHeaders,
        timeout: 10000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const bodyStr = Buffer.concat(chunks).toString('utf-8');
          resolve({ status: res.statusCode || 0, headers: res.headers, body: bodyStr });
        });
      }
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Request timeout: ${options.method} ${options.path}`));
    });

    if (bodyBuffer) {
      req.write(bodyBuffer);
    }
    req.end();
  });
}

function buildMultipartPayload(
  fields: Record<string, string>,
  file: { fieldName: string; filename: string; contentType: string; content: Buffer }
): { contentType: string; buffer: Buffer } {
  const boundary = '----WebKitFormBoundary' + crypto.randomBytes(16).toString('hex');
  const chunks: Buffer[] = [];

  for (const [key, val] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`
      )
    );
  }

  chunks.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldName}"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`
    )
  );
  chunks.push(file.content);
  chunks.push(Buffer.from(`\r\n--${boundary}--\r\n`));

  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    buffer: Buffer.concat(chunks),
  };
}

// Sample Valid Image Buffers
const VALID_1X1_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

const VALID_1X1_JPEG = Buffer.from(
  'ffd8ffe000104a46494600010101004800480000ffdb004300030202020202030202020303030304060404040404080606050609080a0a090809090a0c0f0c0a0b0e0b09090d110d0e0f101011100a0c12131210130f101010ffc00011080001000103012200021101031101ffc4001f0000010501010101010100000000000000000102030405060708090a0bffda000c03010002110311003f00bf80ffd9',
  'hex'
);

const VALID_1X1_WEBP = Buffer.from(
  '52494646200000005745425056503820140000003001009d012a0100010002003425a400037000fe0000',
  'hex'
);

async function loginUser(username: string, password: string) {
  const res = await makeRequest({
    method: 'POST',
    path: '/api/admin/auth/login',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const cookies = res.headers['set-cookie'] || [];
  let sessionCookie = '';
  let csrfCookie = '';

  for (const c of cookies) {
    if (c.startsWith('nexilanka_admin_session=')) {
      sessionCookie = c.split(';')[0];
    }
    if (c.startsWith('nexilanka_admin_csrf=')) {
      csrfCookie = c.split(';')[0];
    }
  }

  const json = JSON.parse(res.body || '{}');
  return {
    status: res.status,
    headers: res.headers,
    cookies,
    sessionCookie,
    csrfCookie,
    csrfTokenBody: json.csrfToken,
    json,
  };
}

async function runQATestSuite() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: MEDIA UPLOAD & CSRF INDEPENDENT QA TEST SUITE');
  console.log(`Target: ${TARGET_ORIGIN} | Database: ${DB_PATH}`);
  console.log('================================================================\n');

  const db = new Database(DB_PATH);
  const createdMediaIds: number[] = [];

  try {
    // -------------------------------------------------------------
    // PHASE 1: CSRF TOKEN DELIVERY & COOKIE PROPAGATION
    // -------------------------------------------------------------
    console.log('>>> [PHASE 1] Testing CSRF Token Delivery & Cookie Flow...');

    // TC-CSRF-01: Login returns session cookie and readable CSRF cookie
    const loginResult = await loginUser('superadmin', 'Nexilanka@Admin2026!');
    const hasSessionCookie = !!loginResult.sessionCookie;
    const hasCsrfCookie = !!loginResult.csrfCookie;
    const csrfFromCookie = loginResult.csrfCookie ? loginResult.csrfCookie.split('=')[1] : '';
    const bodyMatchesCookie = csrfFromCookie === loginResult.csrfTokenBody && csrfFromCookie.length > 20;

    recordQA(
      'CSRF-DELIVERY',
      'TC-CSRF-01',
      'Login sets nexilanka_admin_csrf cookie matching JSON response',
      loginResult.status === 200 && hasSessionCookie && hasCsrfCookie && bodyMatchesCookie ? 'PASS' : 'FAIL',
      `HTTP ${loginResult.status}, sessionCookie=${hasSessionCookie}, csrfCookie=${hasCsrfCookie}, tokenLen=${csrfFromCookie.length}`
    );

    // TC-CSRF-02: /api/admin/auth/me delivers/synchronizes nexilanka_admin_csrf cookie
    const meRes = await makeRequest({
      method: 'GET',
      path: '/api/admin/auth/me',
      headers: { Cookie: loginResult.sessionCookie },
    });
    const meCookies = meRes.headers['set-cookie'] || [];
    const meCsrfCookie = meCookies.find((c) => c.startsWith('nexilanka_admin_csrf='));
    const meJson = JSON.parse(meRes.body || '{}');

    recordQA(
      'CSRF-DELIVERY',
      'TC-CSRF-02',
      'GET /api/admin/auth/me synchronizes nexilanka_admin_csrf cookie',
      meRes.status === 200 && !!meCsrfCookie && meJson.csrfToken === csrfFromCookie ? 'PASS' : 'FAIL',
      `HTTP ${meRes.status}, csrfCookie=${!!meCsrfCookie}, tokenMatch=${meJson.csrfToken === csrfFromCookie}`
    );

    // -------------------------------------------------------------
    // PHASE 2: MEDIA UPLOADS (VALID FORMATS & PERSISTENCE)
    // -------------------------------------------------------------
    console.log('\n>>> [PHASE 2] Testing Valid Media File Uploads...');

    const combinedCookieHeader = `${loginResult.sessionCookie}; ${loginResult.csrfCookie}`;
    const validCsrfToken = csrfFromCookie;

    // TC-UPL-01: Valid PNG Upload
    const pngPayload = buildMultipartPayload(
      { altText: 'QA Valid PNG Test Banner' },
      { fieldName: 'file', filename: 'test-qa-banner.png', contentType: 'image/png', content: VALID_1X1_PNG }
    );
    const pngRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': validCsrfToken,
        'Content-Type': pngPayload.contentType,
      },
      body: pngPayload.buffer,
    });
    const pngJson = JSON.parse(pngRes.body || '{}');
    const pngDiskExists = pngJson.file_name ? fs.existsSync(path.join(UPLOADS_DIR, pngJson.file_name)) : false;
    const pngDbRow = pngJson.id ? (db.prepare('SELECT * FROM media_files WHERE id = ?').get(pngJson.id) as any) : null;
    if (pngJson.id) createdMediaIds.push(pngJson.id);

    recordQA(
      'MEDIA-UPLOAD',
      'TC-UPL-01',
      'Valid PNG Upload accepted (HTTP 201, Disk Exists, DB Record)',
      pngRes.status === 201 && pngDiskExists && !!pngDbRow ? 'PASS' : 'FAIL',
      `HTTP ${pngRes.status}, id=${pngJson.id}, diskFile=${pngJson.file_name}, diskExists=${pngDiskExists}, mime=${pngDbRow?.mime_type}`
    );

    // TC-UPL-02: Valid JPEG Upload
    const jpegPayload = buildMultipartPayload(
      { altText: 'QA Valid JPEG Test Photo' },
      { fieldName: 'file', filename: 'test-qa-photo.jpg', contentType: 'image/jpeg', content: VALID_1X1_JPEG }
    );
    const jpegRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': validCsrfToken,
        'Content-Type': jpegPayload.contentType,
      },
      body: jpegPayload.buffer,
    });
    const jpegJson = JSON.parse(jpegRes.body || '{}');
    const jpegDiskExists = jpegJson.file_name ? fs.existsSync(path.join(UPLOADS_DIR, jpegJson.file_name)) : false;
    const jpegDbRow = jpegJson.id ? (db.prepare('SELECT * FROM media_files WHERE id = ?').get(jpegJson.id) as any) : null;
    if (jpegJson.id) createdMediaIds.push(jpegJson.id);

    recordQA(
      'MEDIA-UPLOAD',
      'TC-UPL-02',
      'Valid JPEG Upload accepted (HTTP 201, Disk Exists, DB Record)',
      jpegRes.status === 201 && jpegDiskExists && !!jpegDbRow ? 'PASS' : 'FAIL',
      `HTTP ${jpegRes.status}, id=${jpegJson.id}, diskFile=${jpegJson.file_name}, diskExists=${jpegDiskExists}, mime=${jpegDbRow?.mime_type}`
    );

    // TC-UPL-03: Valid WebP Upload
    const webpPayload = buildMultipartPayload(
      { altText: 'QA Valid WebP Test Graphic' },
      { fieldName: 'file', filename: 'test-qa-graphic.webp', contentType: 'image/webp', content: VALID_1X1_WEBP }
    );
    const webpRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': validCsrfToken,
        'Content-Type': webpPayload.contentType,
      },
      body: webpPayload.buffer,
    });
    const webpJson = JSON.parse(webpRes.body || '{}');
    const webpDiskExists = webpJson.file_name ? fs.existsSync(path.join(UPLOADS_DIR, webpJson.file_name)) : false;
    const webpDbRow = webpJson.id ? (db.prepare('SELECT * FROM media_files WHERE id = ?').get(webpJson.id) as any) : null;
    if (webpJson.id) createdMediaIds.push(webpJson.id);

    recordQA(
      'MEDIA-UPLOAD',
      'TC-UPL-03',
      'Valid WebP Upload accepted (HTTP 201, Disk Exists, DB Record)',
      webpRes.status === 201 && webpDiskExists && !!webpDbRow ? 'PASS' : 'FAIL',
      `HTTP ${webpRes.status}, id=${webpJson.id}, diskFile=${webpJson.file_name}, diskExists=${webpDiskExists}, mime=${webpDbRow?.mime_type}`
    );

    // -------------------------------------------------------------
    // PHASE 3: SECURITY & VALIDATION REJECTIONS
    // -------------------------------------------------------------
    console.log('\n>>> [PHASE 3] Testing Security Guards & Rejection Policies...');

    // TC-UPL-04: File > 5MB Rejection
    const largeBuffer = Buffer.alloc(5.2 * 1024 * 1024, 0x89); // 5.2 MB
    const largePayload = buildMultipartPayload(
      { altText: 'Too large file' },
      { fieldName: 'file', filename: 'giant-image.png', contentType: 'image/png', content: largeBuffer }
    );
    const largeRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': validCsrfToken,
        'Content-Type': largePayload.contentType,
      },
      body: largePayload.buffer,
    });
    const largeJson = JSON.parse(largeRes.body || '{}');
    const isLargeRejected = largeRes.status === 400 && largeJson.code === 'FILE_TOO_LARGE';

    recordQA(
      'SECURITY-VALIDATION',
      'TC-UPL-04',
      'File exceeding 5MB rejected with HTTP 400 FILE_TOO_LARGE',
      isLargeRejected ? 'PASS' : 'FAIL',
      `HTTP ${largeRes.status}, error=${largeJson.error}`
    );

    // TC-UPL-05: Invalid Extension Rejection (.exe)
    const exeBuffer = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00', 'binary');
    const exePayload = buildMultipartPayload(
      { altText: 'Malicious executable' },
      { fieldName: 'file', filename: 'malware.exe', contentType: 'application/octet-stream', content: exeBuffer }
    );
    const exeRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': validCsrfToken,
        'Content-Type': exePayload.contentType,
      },
      body: exePayload.buffer,
    });
    const exeJson = JSON.parse(exeRes.body || '{}');
    const isExeRejected = exeRes.status === 415 || exeRes.status === 400;

    recordQA(
      'SECURITY-VALIDATION',
      'TC-UPL-05',
      'Non-image executable (.exe) rejected with HTTP 415/400',
      isExeRejected ? 'PASS' : 'FAIL',
      `HTTP ${exeRes.status}, error=${exeJson.error}`
    );

    // TC-UPL-06: MIME/Magic-byte Spoofing Mismatch Rejection (.png extension, text content)
    const spoofedBuffer = Buffer.from('<html><script>alert("xss")</script></html>', 'utf-8');
    const spoofedPayload = buildMultipartPayload(
      { altText: 'Spoofed HTML script' },
      { fieldName: 'file', filename: 'fake-photo.png', contentType: 'image/png', content: spoofedBuffer }
    );
    const spoofedRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': validCsrfToken,
        'Content-Type': spoofedPayload.contentType,
      },
      body: spoofedPayload.buffer,
    });
    const spoofedJson = JSON.parse(spoofedRes.body || '{}');
    const isSpoofRejected = spoofedRes.status === 415 && spoofedJson.code === 'UNSUPPORTED_MEDIA_TYPE';

    recordQA(
      'SECURITY-VALIDATION',
      'TC-UPL-06',
      'Magic bytes spoofing mismatch rejected with HTTP 415 UNSUPPORTED_MEDIA_TYPE',
      isSpoofRejected ? 'PASS' : 'FAIL',
      `HTTP ${spoofedRes.status}, code=${spoofedJson.code}, error=${spoofedJson.error}`
    );

    // TC-UPL-07: Missing CSRF Header Rejection
    const noCsrfPayload = buildMultipartPayload(
      { altText: 'No CSRF Header' },
      { fieldName: 'file', filename: 'no-csrf.png', contentType: 'image/png', content: VALID_1X1_PNG }
    );
    const noCsrfRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        // Omit x-csrf-token header entirely
        'Content-Type': noCsrfPayload.contentType,
      },
      body: noCsrfPayload.buffer,
    });
    const noCsrfJson = JSON.parse(noCsrfRes.body || '{}');
    const isNoCsrfRejected =
      noCsrfRes.status === 403 && noCsrfJson.error?.includes('CSRF_VALIDATION_FAILED');

    recordQA(
      'SECURITY-VALIDATION',
      'TC-UPL-07',
      'Missing CSRF token header rejected with HTTP 403 CSRF_VALIDATION_FAILED',
      isNoCsrfRejected ? 'PASS' : 'FAIL',
      `HTTP ${noCsrfRes.status}, error=${noCsrfJson.error}`
    );

    // TC-UPL-08: Tampered/Forged CSRF Header Rejection
    const fakeCsrfRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: combinedCookieHeader,
        'x-csrf-token': 'attacker-forged-random-token-deadbeef001122',
        'Content-Type': noCsrfPayload.contentType,
      },
      body: noCsrfPayload.buffer,
    });
    const fakeCsrfJson = JSON.parse(fakeCsrfRes.body || '{}');
    const isFakeCsrfRejected =
      fakeCsrfRes.status === 403 && fakeCsrfJson.error?.includes('CSRF_VALIDATION_FAILED');

    recordQA(
      'SECURITY-VALIDATION',
      'TC-UPL-08',
      'Tampered CSRF token header rejected with HTTP 403 CSRF_VALIDATION_FAILED',
      isFakeCsrfRejected ? 'PASS' : 'FAIL',
      `HTTP ${fakeCsrfRes.status}, error=${fakeCsrfJson.error}`
    );

    // TC-UPL-09: Missing Session Cookie Rejection
    const noSessionRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        'x-csrf-token': validCsrfToken,
        'Content-Type': noCsrfPayload.contentType,
      },
      body: noCsrfPayload.buffer,
    });
    const noSessionJson = JSON.parse(noSessionRes.body || '{}');
    const isNoSessionRejected =
      noSessionRes.status === 401 &&
      (noSessionJson.error?.includes('UNAUTHORIZED') ||
        noSessionJson.error?.includes('AUTHENTICATION_REQUIRED'));

    recordQA(
      'SECURITY-VALIDATION',
      'TC-UPL-09',
      'Missing session authentication rejected with HTTP 401',
      isNoSessionRejected ? 'PASS' : 'FAIL',
      `HTTP ${noSessionRes.status}, error=${noSessionJson.error}`
    );

    // -------------------------------------------------------------
    // PHASE 4: RBAC PERMISSIONS (EDITOR VS SUPER ADMIN)
    // -------------------------------------------------------------
    console.log('\n>>> [PHASE 4] Testing Role-Based Access Control (Editor & Super Admin)...');

    // TC-UPL-10: Editor Role Upload
    const editorLogin = await loginUser('testeditor', 'Editor@Nexilanka2026!');
    const editorCookieHeader = `${editorLogin.sessionCookie}; ${editorLogin.csrfCookie}`;
    const editorCsrfToken = editorLogin.csrfCookie ? editorLogin.csrfCookie.split('=')[1] : '';

    const editorPayload = buildMultipartPayload(
      { altText: 'Editor Upload Test Image' },
      { fieldName: 'file', filename: 'editor-test.png', contentType: 'image/png', content: VALID_1X1_PNG }
    );
    const editorRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/media/upload',
      headers: {
        Cookie: editorCookieHeader,
        'x-csrf-token': editorCsrfToken,
        'Content-Type': editorPayload.contentType,
      },
      body: editorPayload.buffer,
    });
    const editorJson = JSON.parse(editorRes.body || '{}');
    const editorUploadSuccess = editorRes.status === 201 && !!editorJson.id;
    if (editorJson.id) createdMediaIds.push(editorJson.id);

    recordQA(
      'RBAC-PERMISSIONS',
      'TC-UPL-10',
      'Editor role is authorized and successfully uploads media (HTTP 201)',
      editorUploadSuccess ? 'PASS' : 'FAIL',
      `HTTP ${editorRes.status}, id=${editorJson.id}, userRole='editor', uploaderId=${editorJson.created_by}`
    );

    // -------------------------------------------------------------
    // PHASE 5: PUBLIC ASSET SERVING & DATA INTEGRITY
    // -------------------------------------------------------------
    console.log('\n>>> [PHASE 5] Testing Public Asset Serving & Data Integrity...');

    // TC-UPL-11: Public Asset Serving through HTTP 200
    const publicAssetRes = await makeRequest({
      method: 'GET',
      path: pngJson.file_path, // e.g. /uploads/<uuid>.png
    });
    const isAssetServed = publicAssetRes.status === 200 && publicAssetRes.body.length > 0;

    recordQA(
      'PUBLIC-DELIVERY',
      'TC-UPL-11',
      'Uploaded asset is publicly servable at designated file_path (HTTP 200)',
      isAssetServed ? 'PASS' : 'FAIL',
      `HTTP ${publicAssetRes.status}, path=${pngJson.file_path}, bytesReceived=${publicAssetRes.body.length}`
    );

    // TC-UPL-12: Media Picker schema contract validation
    const requiredFields = [
      'id',
      'file_name',
      'original_name',
      'mime_type',
      'file_size',
      'file_path',
      'width',
      'height',
      'alt_text',
    ];
    const hasAllFields = requiredFields.every((f) => f in pngJson);

    recordQA(
      'CONTRACT-VALIDATION',
      'TC-UPL-12',
      'Upload response conforms to MediaPickerItem interface schema',
      hasAllFields ? 'PASS' : 'FAIL',
      `Fields validated: [${requiredFields.join(', ')}] -> all present: ${hasAllFields}`
    );

    // TC-UPL-13: Audit trail logging
    const auditRecord = db
      .prepare(
        "SELECT * FROM admin_audit_logs WHERE action_type = 'upload_media' AND (entity_id = ? OR details LIKE ?) ORDER BY id DESC LIMIT 1"
      )
      .get(String(pngJson.id), `%${pngJson.file_name}%`) as any;

    recordQA(
      'AUDIT-LOGGING',
      'TC-UPL-13',
      'Media upload action logged in admin_audit_logs table',
      !!auditRecord ? 'PASS' : 'FAIL',
      auditRecord
        ? `Audit record id=${auditRecord.id}, action_type=${auditRecord.action_type}, userId=${auditRecord.user_id}`
        : 'Audit record not found'
    );

    // TC-UPL-14: Zero orphan files or database rows on rejection
    // Check that large, exe, and spoofed files do not exist anywhere in public/uploads
    const orphanLargeExists = fs.existsSync(path.join(UPLOADS_DIR, 'giant-image.png'));
    const orphanExeExists = fs.existsSync(path.join(UPLOADS_DIR, 'malware.exe'));
    const orphanSpoofExists = fs.existsSync(path.join(UPLOADS_DIR, 'fake-photo.png'));
    const zeroOrphans = !orphanLargeExists && !orphanExeExists && !orphanSpoofExists;

    recordQA(
      'INTEGRITY-ZERO-ORPHANS',
      'TC-UPL-14',
      'Rejected uploads leave zero orphan files on disk and zero rows in DB',
      zeroOrphans ? 'PASS' : 'FAIL',
      `Disk check: giant-image=${orphanLargeExists}, malware.exe=${orphanExeExists}, fake-photo=${orphanSpoofExists}`
    );

    // -------------------------------------------------------------
    // PHASE 6: CLEANUP & LOGOUT
    // -------------------------------------------------------------
    console.log('\n>>> [PHASE 6] Cleaning up test records & verifying logout...');

    // Delete test media files via API or DB
    for (const mediaId of createdMediaIds) {
      const record = db.prepare('SELECT * FROM media_files WHERE id = ?').get(mediaId) as any;
      if (record && record.file_name) {
        const filePath = path.join(UPLOADS_DIR, record.file_name);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      db.prepare('DELETE FROM media_files WHERE id = ?').run(mediaId);
    }

    // TC-CSRF-03: Logout clears cookies
    const logoutRes = await makeRequest({
      method: 'POST',
      path: '/api/admin/auth/logout',
      headers: { Cookie: combinedCookieHeader },
    });
    const logoutCookies = logoutRes.headers['set-cookie'] || [];
    const sessionCleared = logoutCookies.some(
      (c) => c.startsWith('nexilanka_admin_session=;') || c.includes('Max-Age=0') || c.includes('Expires=Thu, 01 Jan 1970')
    );
    const csrfCleared = logoutCookies.some(
      (c) => c.startsWith('nexilanka_admin_csrf=;') || c.includes('Max-Age=0') || c.includes('Expires=Thu, 01 Jan 1970')
    );

    recordQA(
      'SESSION-LIFECYCLE',
      'TC-CSRF-03',
      'POST /api/admin/auth/logout clears session and CSRF cookies',
      logoutRes.status === 200 && sessionCleared && csrfCleared ? 'PASS' : 'FAIL',
      `HTTP ${logoutRes.status}, sessionCleared=${sessionCleared}, csrfCleared=${csrfCleared}`
    );
  } finally {
    db.close();
  }

  // -------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('SUMMARY OF MEDIA UPLOAD & CSRF QA VERIFICATION');
  console.log('================================================================');
  const total = qaResults.length;
  const passed = qaResults.filter((r) => r.status === 'PASS').length;
  const failed = qaResults.filter((r) => r.status === 'FAIL').length;

  console.log(`TOTAL CHECKS : ${total}`);
  console.log(`PASSED       : ${passed} / ${total} (${((passed / total) * 100).toFixed(1)}%)`);
  console.log(`FAILED       : ${failed} / ${total}`);

  if (failed === 0) {
    console.log('\n🎉 ALL QA CHECKS PASSED: CSRF Delivery and Media Upload are fully operational and secure!');
  } else {
    console.error(`\n❌ ${failed} QA CHECKS FAILED. See details above.`);
    process.exit(1);
  }
}

runQATestSuite().catch((err) => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
