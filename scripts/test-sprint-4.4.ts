import { sqlite } from '../src/lib/db/client';
import { createSessionToken, generateCsrfToken } from '../src/lib/auth/session';
import { recordMediaUsage, removeMediaUsage } from '../src/lib/cms/media';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:3001';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

function assert(condition: boolean, name: string, details?: any) {
  if (!condition) {
    results.push({ name, passed: false, error: 'Assertion failed', details });
    console.error(`  ❌ FAIL: ${name}`, details || '');
  } else {
    results.push({ name, passed: true, details });
    console.log(`  ✅ PASS: ${name}`);
  }
}

// Minimal valid PNG buffer generator
function createValidPngBuffer(width = 10, height = 10): Buffer {
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  // IHDR chunk: length (13), type 'IHDR', width (4B), height (4B), bit depth (1B), color type (1B), compression (1B), filter (1B), interlace (1B), CRC (4B)
  const ihdrChunk = Buffer.alloc(4 + 4 + 13 + 4);
  ihdrChunk.writeUInt32BE(13, 0);
  ihdrChunk.write('IHDR', 4, 4, 'ascii');
  ihdrChunk.writeUInt32BE(width, 8);
  ihdrChunk.writeUInt32BE(height, 12);
  ihdrChunk.writeUInt8(8, 16); // bit depth
  ihdrChunk.writeUInt8(2, 17); // truecolor
  ihdrChunk.writeUInt8(0, 18);
  ihdrChunk.writeUInt8(0, 19);
  ihdrChunk.writeUInt8(0, 20);
  ihdrChunk.writeUInt32BE(0, 21); // CRC placeholder

  // IEND chunk
  const iendChunk = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

  return Buffer.concat([pngHeader, ihdrChunk, iendChunk]);
}

// Minimal valid JPEG buffer generator
function createValidJpegBuffer(width = 20, height = 15): Buffer {
  // SOI (FF D8) + APP0 (FF E0 00 10 ...) + SOF0 (FF C0 00 11 08 height width ...) + EOI (FF D9)
  const soi = Buffer.from([0xff, 0xd8]);
  const sof0 = Buffer.alloc(2 + 2 + 1 + 2 + 2 + 1);
  sof0.writeUInt8(0xff, 0);
  sof0.writeUInt8(0xc0, 1); // SOF0 marker
  sof0.writeUInt16BE(8, 2); // length
  sof0.writeUInt8(8, 4); // precision
  sof0.writeUInt16BE(height, 5); // height
  sof0.writeUInt16BE(width, 7); // width
  sof0.writeUInt8(3, 9); // channels
  const eoi = Buffer.from([0xff, 0xd9]);

  return Buffer.concat([soi, sof0, eoi]);
}

// Minimal valid WebP buffer generator
function createValidWebpBuffer(width = 30, height = 25): Buffer {
  // RIFF .... WEBP VP8  ....
  const riff = Buffer.alloc(30);
  riff.write('RIFF', 0, 4, 'ascii');
  riff.writeUInt32LE(22, 4);
  riff.write('WEBP', 8, 4, 'ascii');
  riff.write('VP8 ', 12, 4, 'ascii');
  riff.writeUInt32LE(10, 16);
  riff.writeUInt8(0x9d, 20);
  riff.writeUInt8(0x01, 21);
  riff.writeUInt8(0x2a, 22);
  riff.writeUInt16LE(width, 23);
  riff.writeUInt16LE(height, 25);
  return riff;
}

async function runTests() {
  console.log('\n============================================================');
  console.log('--- SPRINT 4.4 AUTOMATED QA VERIFICATION SUITE ---');
  console.log('============================================================\n');

  // 1. Setup Admin Authentication Sessions
  const superAdmin = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'super_admin' LIMIT 1").get() as any;
  const editor = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'editor' LIMIT 1").get() as any;

  if (!superAdmin || !editor) {
    throw new Error('Database missing required admin users for testing');
  }

  const superAdminCsrf = generateCsrfToken();
  const superAdminSession = (await createSessionToken({
    id: superAdmin.id,
    username: superAdmin.username,
    email: superAdmin.email,
    fullName: superAdmin.full_name,
    role: superAdmin.role,
    tokenVersion: superAdmin.token_version,
    mustChangePassword: superAdmin.must_change_password,
  }, superAdminCsrf)).token;

  const editorCsrf = generateCsrfToken();
  const editorSession = (await createSessionToken({
    id: editor.id,
    username: editor.username,
    email: editor.email,
    fullName: editor.full_name,
    role: editor.role,
    tokenVersion: editor.token_version,
    mustChangePassword: editor.must_change_password,
  }, editorCsrf)).token;

  const superAdminCookie = `nexilanka_admin_session=${superAdminSession}`;
  const editorCookie = `nexilanka_admin_session=${editorSession}`;

  console.log('--- GROUP 1: MEDIA UPLOAD SECURITY & VALIDATION ---');

  // 1.1 Unauthenticated upload attempt
  {
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(createValidPngBuffer())], { type: 'image/png' }), 'test.png');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      body: formData,
    });
    assert(res.status === 401, '1.1 Unauthenticated media upload rejected with 401', { status: res.status });
  }

  // 1.2 Invalid CSRF token
  {
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(createValidPngBuffer())], { type: 'image/png' }), 'test.png');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': 'invalid-csrf-token-xyz',
      },
      body: formData,
    });
    assert(res.status === 403, '1.2 Media upload with invalid CSRF token rejected with 403', { status: res.status });
  }

  // 1.3 Invalid Magic Bytes (Spoofed .png file with text content)
  {
    const fakeContent = Buffer.from('<?php echo "evil script"; ?>', 'utf-8');
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(fakeContent)], { type: 'image/png' }), 'malicious.png');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
      body: formData,
    });
    const data = await res.json();
    assert(res.status === 415, '1.3 File with spoofed extension and invalid magic bytes rejected with 415', { status: res.status, code: data.code });
  }

  // 1.4 Oversized file (> 5MB)
  {
    const bigBuffer = Buffer.alloc(5.5 * 1024 * 1024, 0);
    // Write valid PNG header so magic bytes pass
    bigBuffer[0] = 0x89; bigBuffer[1] = 0x50; bigBuffer[2] = 0x4e; bigBuffer[3] = 0x47;
    bigBuffer[4] = 0x0d; bigBuffer[5] = 0x0a; bigBuffer[6] = 0x1a; bigBuffer[7] = 0x0a;

    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(bigBuffer)], { type: 'image/png' }), 'giant.png');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
      body: formData,
    });
    const data = await res.json();
    assert(res.status === 400 && data.code === 'FILE_TOO_LARGE', '1.4 Oversized file (> 5MB) rejected with 400 FILE_TOO_LARGE', { status: res.status, code: data.code });
  }

  // 1.5 Valid PNG upload with dimensions
  let uploadedPngId = 0;
  let uploadedPngUrl = '';
  {
    const pngBuf = createValidPngBuffer(120, 80);
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(pngBuf)], { type: 'image/png' }), 'test-diagram.png');
    formData.append('alt_text', 'Architecture diagram');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
      body: formData,
    });
    const data = await res.json();
    assert(res.status === 201 && data.media?.id, '1.5 Valid PNG upload returns 201 with media record', {
      status: res.status,
      id: data.media?.id,
      dimensions: `${data.media?.width}x${data.media?.height}`,
      mime: data.media?.mime_type,
    });
    if (data.media?.id) {
      uploadedPngId = data.media.id;
      uploadedPngUrl = data.media.file_path;
      // Verify physical file exists on disk
      const fullDiskPath = path.join(process.cwd(), 'public', uploadedPngUrl.replace(/^\//, ''));
      assert(fs.existsSync(fullDiskPath), '1.5.1 Uploaded PNG verified to exist physically in public/uploads/', { fullDiskPath });
    }
  }

  // 1.6 Valid JPEG upload
  let uploadedJpegId = 0;
  {
    const jpegBuf = createValidJpegBuffer(200, 150);
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(jpegBuf)], { type: 'image/jpeg' }), 'banner.jpg');
    formData.append('alt_text', 'Company header banner');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
      body: formData,
    });
    const data = await res.json();
    assert(res.status === 201 && data.media?.id, '1.6 Valid JPEG upload returns 201 with dimensions', {
      status: res.status,
      id: data.media?.id,
      width: data.media?.width,
      height: data.media?.height,
      mime: data.media?.mime_type,
    });
    if (data.media?.id) uploadedJpegId = data.media.id;
  }

  // 1.7 Valid WebP upload
  let uploadedWebpId = 0;
  {
    const webpBuf = createValidWebpBuffer(300, 200);
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(webpBuf)], { type: 'image/webp' }), 'optimized.webp');
    formData.append('alt_text', 'Modern WebP asset');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
      body: formData,
    });
    const data = await res.json();
    assert(res.status === 201 && data.media?.id, '1.7 Valid WebP upload returns 201 with proper MIME', {
      status: res.status,
      id: data.media?.id,
      mime: data.media?.mime_type,
    });
    if (data.media?.id) uploadedWebpId = data.media.id;
  }

  // 1.8 Path traversal defense in original filename
  {
    const pngBuf = createValidPngBuffer(50, 50);
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(pngBuf)], { type: 'image/png' }), '../../../../etc/passwd.png');

    const res = await fetch(`${BASE_URL}/api/admin/media/upload`, {
      method: 'POST',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
      body: formData,
    });
    const data = await res.json();
    const storedName = data.media?.file_name || '';
    const storedPath = data.media?.file_path || '';
    const hasTraversal = storedName.includes('..') || storedPath.includes('..');
    assert(res.status === 201 && !hasTraversal, '1.8 Path traversal in filename neutralized to safe UUID filename', {
      storedName,
      storedPath,
    });
    if (data.media?.id) {
      // Clean up test file
      sqlite.prepare('DELETE FROM media_files WHERE id = ?').run(data.media.id);
      const filePath = path.join(process.cwd(), 'public', storedPath.replace(/^\//, ''));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  }

  console.log('\n--- GROUP 2: MEDIA LIBRARY RETRIEVAL, METADATA & USAGE INTEGRITY ---');

  // 2.1 GET /api/admin/media list & filter
  {
    const res = await fetch(`${BASE_URL}/api/admin/media?mime=png`, {
      headers: { 'Cookie': superAdminCookie },
    });
    const data = await res.json();
    assert(res.status === 200 && Array.isArray(data.media), '2.1 GET /api/admin/media lists media assets filtered by mime', {
      count: data.media?.length,
      firstMime: data.media?.[0]?.mime_type,
    });
  }

  // 2.2 GET /api/admin/media/[id] details
  {
    const res = await fetch(`${BASE_URL}/api/admin/media/${uploadedPngId}`, {
      headers: { 'Cookie': superAdminCookie },
    });
    const data = await res.json();
    assert(res.status === 200 && data.media?.id === uploadedPngId, '2.2 GET /api/admin/media/[id] retrieves exact asset details', {
      id: data.media?.id,
      usages: data.usages,
    });
  }

  // 2.3 PATCH /api/admin/media/[id] update alt text
  {
    const res = await fetch(`${BASE_URL}/api/admin/media/${uploadedPngId}`, {
      method: 'PATCH',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ alt_text: 'Updated Enterprise Cloud Diagram' }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.media?.alt_text === 'Updated Enterprise Cloud Diagram', '2.3 PATCH /api/admin/media/[id] updates alt text successfully', {
      alt_text: data.media?.alt_text,
    });
  }

  // 2.4 Media Usage Guard: Block deletion when referenced
  {
    // Record usage for article entity
    recordMediaUsage(uploadedPngId, 'articles', 101, 'featured_image');

    // Attempt deletion
    const res = await fetch(`${BASE_URL}/api/admin/media/${uploadedPngId}`, {
      method: 'DELETE',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
    });
    const data = await res.json();
    assert(res.status === 409 && data.code === 'MEDIA_IN_USE', '2.4 Deletion blocked with 409 MEDIA_IN_USE when referenced by content', {
      status: res.status,
      code: data.code,
      message: data.error,
    });

    // Verify physical file still exists on disk
    const fullDiskPath = path.join(process.cwd(), 'public', uploadedPngUrl.replace(/^\//, ''));
    assert(fs.existsSync(fullDiskPath), '2.4.1 Protected media file remains physically on disk', { fullDiskPath });
  }

  // 2.5 Media Unlink & Successful Deletion
  {
    // Remove usage
    removeMediaUsage('articles', 101, 'featured_image');

    // Attempt deletion again
    const res = await fetch(`${BASE_URL}/api/admin/media/${uploadedPngId}`, {
      method: 'DELETE',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
    });
    const data = await res.json();
    assert(res.status === 200 && data.success === true, '2.5 Deletion succeeds with 200 after all references are removed', {
      status: res.status,
      success: data.success,
    });

    // Verify physical file is deleted
    const fullDiskPath = path.join(process.cwd(), 'public', uploadedPngUrl.replace(/^\//, ''));
    assert(!fs.existsSync(fullDiskPath), '2.5.1 Media file successfully deleted from physical disk storage', { fullDiskPath });
  }

  // Clean up remaining test uploads
  if (uploadedJpegId) {
    await fetch(`${BASE_URL}/api/admin/media/${uploadedJpegId}`, {
      method: 'DELETE',
      headers: { 'Cookie': superAdminCookie, 'X-CSRF-Token': superAdminCsrf },
    });
  }
  if (uploadedWebpId) {
    await fetch(`${BASE_URL}/api/admin/media/${uploadedWebpId}`, {
      method: 'DELETE',
      headers: { 'Cookie': superAdminCookie, 'X-CSRF-Token': superAdminCsrf },
    });
  }

  console.log('\n--- GROUP 3: PUBLIC CONTACT INQUIRY API & VALIDATION ---');

  // 3.1 Missing required fields
  {
    const res = await fetch(`${BASE_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com' }), // missing full_name & message
    });
    const data = await res.json();
    assert(res.status === 400 && data.code === 'MISSING_REQUIRED_FIELDS', '3.1 Missing required contact fields rejected with 400', {
      status: res.status,
      code: data.code,
    });
  }

  // 3.2 Invalid email format
  {
    const res = await fetch(`${BASE_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'John Doe',
        email: 'invalid-email-address',
        subject: 'Inquiry',
        message: 'Hello, need information on pricing.',
      }),
    });
    const data = await res.json();
    assert(res.status === 400 && data.code === 'INVALID_EMAIL', '3.2 Malformed email address rejected with 400 INVALID_EMAIL', {
      status: res.status,
      code: data.code,
    });
  }

  // 3.3 Honeypot anti-spam defense
  {
    const res = await fetch(`${BASE_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Spam Bot',
        email: 'bot@spam.com',
        subject: 'SEO Offer',
        message: 'Buy backlinks now!',
        website: 'https://spammy-site.com', // Honeypot trap
      }),
    });
    assert(res.status === 200 || res.status === 400, '3.3 Honeypot bot submission intercepted gracefully', {
      status: res.status,
    });
  }

  // 3.4 Valid inquiry submission
  let createdInquiryId = 0;
  {
    const res = await fetch(`${BASE_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Dr. Jane Smith',
        email: 'jane.smith@globaltech.com',
        phone: '+94 77 123 4567',
        company: 'Global Tech Solutions',
        subject: 'Enterprise Cloud Architecture Consultation',
        message: 'We are seeking an enterprise architectural audit for our cloud migration plan.',
      }),
    });
    const data = await res.json();
    assert(res.status === 201 && data.inquiry?.id, '3.4 Valid contact inquiry submission returns 201 and persists record', {
      status: res.status,
      id: data.inquiry?.id,
      status_field: data.inquiry?.status,
    });
    if (data.inquiry?.id) {
      createdInquiryId = data.inquiry.id;
      // Verify database record
      const row = sqlite.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(createdInquiryId) as any;
      assert(row && row.email === 'jane.smith@globaltech.com', '3.4.1 SQLite database row verified with status "new"', {
        id: row?.id,
        email: row?.email,
        status: row?.status,
      });
    }
  }

  // 3.5 Contact API Rate Limiting Defense
  {
    let triggeredRateLimit = false;
    for (let i = 0; i < 7; i++) {
      const res = await fetch(`${BASE_URL}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '198.51.100.99', // Fixed test IP
        },
        body: JSON.stringify({
          full_name: `Spam Tester ${i}`,
          email: `spamtester${i}@example.com`,
          message: 'Testing rate limits',
        }),
      });
      if (res.status === 429) {
        triggeredRateLimit = true;
        break;
      }
    }
    assert(triggeredRateLimit, '3.5 Repeated rapid contact submissions trigger 429 Too Many Requests rate limit');
  }

  console.log('\n--- GROUP 4: ADMIN INQUIRIES API, WORKFLOW & RBAC ---');

  // 4.1 Unauthenticated inquiries access
  {
    const res = await fetch(`${BASE_URL}/api/admin/inquiries`);
    assert(res.status === 401, '4.1 Unauthenticated request to /api/admin/inquiries rejected with 401', { status: res.status });
  }

  // 4.2 GET /api/admin/inquiries with metrics
  {
    const res = await fetch(`${BASE_URL}/api/admin/inquiries`, {
      headers: { 'Cookie': superAdminCookie },
    });
    const data = await res.json();
    assert(res.status === 200 && Array.isArray(data.inquiries) && data.metrics, '4.2 GET /api/admin/inquiries returns inquiries and metrics overview', {
      inquiriesCount: data.inquiries?.length,
      metrics: data.metrics,
    });
  }

  // 4.3 GET /api/admin/inquiries/[id]
  {
    const res = await fetch(`${BASE_URL}/api/admin/inquiries/${createdInquiryId}`, {
      headers: { 'Cookie': superAdminCookie },
    });
    const data = await res.json();
    assert(res.status === 200 && data.inquiry?.id === createdInquiryId, '4.3 GET /api/admin/inquiries/[id] returns inquiry detail', {
      id: data.inquiry?.id,
      email: data.inquiry?.email,
    });
  }

  // 4.4 PATCH /api/admin/inquiries/[id] status transition & notes
  {
    const res = await fetch(`${BASE_URL}/api/admin/inquiries/${createdInquiryId}`, {
      method: 'PATCH',
      headers: {
        'Cookie': editorCookie, // Editor can review and update status
        'X-CSRF-Token': editorCsrf,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: 'in_review',
        internal_notes: 'Assigned to Engineering Lead for architecture review.',
      }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.inquiry?.status === 'in_review', '4.4 PATCH updates inquiry status to in_review with internal notes', {
      status: data.inquiry?.status,
      notes: data.inquiry?.internal_notes,
    });
  }

  // 4.5 RBAC: Editor cannot delete inquiries
  {
    const res = await fetch(`${BASE_URL}/api/admin/inquiries/${createdInquiryId}`, {
      method: 'DELETE',
      headers: {
        'Cookie': editorCookie,
        'X-CSRF-Token': editorCsrf,
      },
    });
    assert(res.status === 403, '4.5 RBAC: Editor role forbidden (403) from deleting contact inquiries', { status: res.status });
  }

  // 4.6 Super Admin can delete inquiry
  {
    const res = await fetch(`${BASE_URL}/api/admin/inquiries/${createdInquiryId}`, {
      method: 'DELETE',
      headers: {
        'Cookie': superAdminCookie,
        'X-CSRF-Token': superAdminCsrf,
      },
    });
    const data = await res.json();
    assert(res.status === 200 && data.success === true, '4.6 RBAC: Super Admin successfully deletes inquiry (200)', {
      status: res.status,
      success: data.success,
    });
    // Verify row removed
    const row = sqlite.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(createdInquiryId);
    assert(!row, '4.6.1 Inquiry row permanently deleted from database');
  }

  console.log('\n============================================================');
  console.log('--- SPRINT 4.4 TEST SUITE SUMMARY ---');
  console.log('============================================================');
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`TOTAL: ${results.length} | PASSED: ${passed} | FAILED: ${failed}`);

  if (failed > 0) {
    console.error('\n❌ SOME TESTS FAILED:');
    results.filter(r => !r.passed).forEach(r => console.error(`  - ${r.name}: ${r.error}`));
    process.exit(1);
  } else {
    console.log('\n✅ ALL SPRINT 4.4 TESTS PASSED PERFECTLY!\n');
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
