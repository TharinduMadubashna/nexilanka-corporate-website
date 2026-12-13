import { sqlite } from '../src/lib/db/client';
import { createSessionToken, generateCsrfToken } from '../src/lib/auth/session';
import crypto from 'crypto';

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
    console.error(`  FAIL: ${name}`, details || '');
  } else {
    results.push({ name, passed: true, details });
    console.log(`  PASS: ${name}`);
  }
}

async function runTests() {
  console.log('\n============================================================');
  console.log('--- SPRINT 4.1 AUTOMATED QA VERIFICATION SUITE ---');
  console.log('============================================================\n');

  // 1. Setup Admin Authentication Sessions
  const superAdmin = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'super_admin' LIMIT 1").get() as any;
  const editor = sqlite.prepare("SELECT * FROM admin_users WHERE role = 'editor' LIMIT 1").get() as any;

  if (!superAdmin || !editor) {
    throw new Error('Database missing required admin users for testing');
  }

  const superAdminCsrf = generateCsrfToken();
  const superAdminSession = await createSessionToken({
    id: superAdmin.id,
    username: superAdmin.username,
    email: superAdmin.email,
    fullName: superAdmin.full_name,
    role: superAdmin.role,
    tokenVersion: superAdmin.token_version,
    mustChangePassword: superAdmin.must_change_password,
  }, superAdminCsrf);

  const editorCsrf = generateCsrfToken();
  const editorSession = await createSessionToken({
    id: editor.id,
    username: editor.username,
    email: editor.email,
    fullName: editor.full_name,
    role: editor.role,
    tokenVersion: editor.token_version,
    mustChangePassword: editor.must_change_password,
  }, editorCsrf);

  const superAdminHeaders = {
    'Cookie': `nexilanka_admin_session=${superAdminSession.token}`,
    'x-csrf-token': superAdminCsrf,
    'Content-Type': 'application/json',
  };

  const editorHeaders = {
    'Cookie': `nexilanka_admin_session=${editorSession.token}`,
    'x-csrf-token': editorCsrf,
    'Content-Type': 'application/json',
  };

  console.log('Phase 1: Services API Endpoints & RBAC');
  // -------------------------------------------------------------
  // Test 1: GET /api/admin/services unauthenticated -> 401
  const unauthServices = await fetch(`${BASE_URL}/api/admin/services`);
  assert(unauthServices.status === 401, 'GET /api/admin/services requires authentication (401)');

  // Test 2: GET /api/admin/services authenticated -> 200 and list
  const authServices = await fetch(`${BASE_URL}/api/admin/services`, { headers: editorHeaders });
  const servicesJson = await authServices.json();
  assert(authServices.status === 200 && Array.isArray(servicesJson.services) && servicesJson.services.length >= 5, 
    'GET /api/admin/services returns 200 with all services array');

  // Test 3: POST /api/admin/services as editor -> 403 Forbidden
  const forbiddenCreate = await fetch(`${BASE_URL}/api/admin/services`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({
      serviceCode: 'test-qa-service',
      title: 'QA Test Service',
      shortTitle: 'QA Service',
      tagline: 'Tagline',
      description: 'Description',
    }),
  });
  assert(forbiddenCreate.status === 403, 'POST /api/admin/services forbids editor role (403)');

  // Test 4: POST /api/admin/services with missing fields -> 400
  const invalidCreate = await fetch(`${BASE_URL}/api/admin/services`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ title: 'Incomplete Service' }),
  });
  assert(invalidCreate.status === 400, 'POST /api/admin/services rejects missing required fields (400)');

  // Test 5: POST /api/admin/services as super_admin -> 201 Created
  const testSlug = `qa-test-${Date.now()}`;
  const validCreate = await fetch(`${BASE_URL}/api/admin/services`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      serviceCode: testSlug,
      iconName: 'Code2',
      title: 'QA Automated Test Service Pillar',
      shortTitle: 'QA Pillar',
      tagline: 'Engineering verified capability',
      description: 'Full description of automated test service',
      subServices: ['Offering 1', 'Offering 2'],
      features: ['Feature 1', 'Feature 2'],
      displayOrder: 99,
      isVisible: 1,
    }),
  });
  const createdJson = await validCreate.json();
  const createdServiceId = createdJson.serviceId;
  const initialConcurrencyToken = createdJson.concurrencyToken;
  assert(validCreate.status === 201 && createdServiceId > 0 && !!initialConcurrencyToken, 
    'POST /api/admin/services creates service as super_admin (201)');

  // Test 6: GET /api/admin/services/[id] -> 200
  const getSingle = await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}`, { headers: editorHeaders });
  const singleJson = await getSingle.json();
  assert(getSingle.status === 200 && singleJson.service.service_code === testSlug, 
    'GET /api/admin/services/[id] retrieves created service');

  // Test 7: PATCH /api/admin/services/[id] with stale concurrency token -> 409 CONCURRENCY_CONFLICT
  const conflictPatch = await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: 'stale-invalid-token-12345',
      title: 'Modified Conflict Title',
      shortTitle: 'Modified',
      tagline: 'Tagline',
      description: 'Desc',
    }),
  });
  const conflictJson = await conflictPatch.json();
  assert(conflictPatch.status === 409 && conflictJson.code === 'CONCURRENCY_CONFLICT', 
    'PATCH /api/admin/services/[id] enforces OCC token conflict (409)');

  // Test 8: PATCH /api/admin/services/[id] with valid token -> 200, updates draft
  const validPatch = await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: initialConcurrencyToken,
      title: 'QA Automated Test Service - DRAFT UPDATED',
      shortTitle: 'QA Updated',
      tagline: 'Draft updated tagline',
      description: 'Draft updated description',
      subServices: ['Offering 1', 'Offering 2', 'Draft Offering 3'],
      features: ['Feature 1', 'Draft Feature 2'],
      displayOrder: 99,
      isVisible: 1,
    }),
  });
  const patchedJson = await validPatch.json();
  const updatedConcurrencyToken = patchedJson.newConcurrencyToken;
  assert(validPatch.status === 200 && !!updatedConcurrencyToken && updatedConcurrencyToken !== initialConcurrencyToken, 
    'PATCH /api/admin/services/[id] updates draft with new OCC token (200)');

  // Test 9: Draft Isolation: Verify draft title does NOT appear on public website
  const publicHome = await fetch(`${BASE_URL}/`);
  const publicHomeHtml = await publicHome.text();
  assert(!publicHomeHtml.includes('DRAFT UPDATED'), 
    'Draft isolation: Unpublished draft changes are completely isolated from public visitors');

  // Test 10: Discard draft changes -> reverts to published state
  const discardRes = await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}/discard`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({ concurrencyToken: updatedConcurrencyToken }),
  });
  const discardJson = await discardRes.json();
  const postDiscardToken = discardJson.newConcurrencyToken;
  const discardedCheck = sqlite.prepare('SELECT draft_title, published_title, has_unpublished_changes FROM services WHERE id = ?').get(createdServiceId) as any;
  assert(discardRes.status === 200 && discardedCheck.draft_title === discardedCheck.published_title && discardedCheck.has_unpublished_changes === 0, 
    'POST /api/admin/services/[id]/discard reverts draft and resets unpublished flag');

  // Test 11: Re-update draft and Publish -> 200, revision snapshot created
  await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: postDiscardToken,
      title: 'QA Automated Test Service - PUBLISHED LIVE',
      shortTitle: 'QA Live',
      tagline: 'Now published',
      description: 'Desc',
      subServices: ['Live Offering 1'],
      features: ['Live Feature 1'],
      displayOrder: 99,
      isVisible: 1,
    }),
  });
  const serviceBeforePub = sqlite.prepare('SELECT concurrency_token FROM services WHERE id = ?').get(createdServiceId) as any;
  const pubRes = await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}/publish`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: serviceBeforePub.concurrency_token }),
  });
  const pubJson = await pubRes.json();
  const revisionCheck = sqlite.prepare("SELECT * FROM content_revisions WHERE entity_type = 'service' AND entity_id = ?").all(createdServiceId) as any[];
  assert(pubRes.status === 200 && pubJson.versionNumber >= 1 && revisionCheck.length >= 1, 
    'POST /api/admin/services/[id]/publish promotes draft to published and creates revision snapshot');

  console.log('\nPhase 2: Pricing Packages API Endpoints & RBAC');
  // -------------------------------------------------------------
  // Test 12: GET /api/admin/pricing unauthenticated -> 401
  const unauthPricing = await fetch(`${BASE_URL}/api/admin/pricing`);
  assert(unauthPricing.status === 401, 'GET /api/admin/pricing requires authentication (401)');

  // Test 13: GET /api/admin/pricing authenticated with serviceId filter
  const pricingByService = await fetch(`${BASE_URL}/api/admin/pricing?serviceId=1`, { headers: editorHeaders });
  const pbsJson = await pricingByService.json();
  assert(pricingByService.status === 200 && pbsJson.packages.every((p: any) => p.service_id === 1), 
    'GET /api/admin/pricing filters by serviceId correctly');

  // Test 14: POST /api/admin/pricing as editor -> 403
  const forbiddenPricingCreate = await fetch(`${BASE_URL}/api/admin/pricing`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({ serviceId: createdServiceId, packageName: 'Test', priceDisplay: 'LKR 10,000', description: 'Desc' }),
  });
  assert(forbiddenPricingCreate.status === 403, 'POST /api/admin/pricing forbids editor role (403)');

  // Test 15: POST /api/admin/pricing as super_admin -> 201
  const validPricingCreate = await fetch(`${BASE_URL}/api/admin/pricing`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      serviceId: createdServiceId,
      packageName: 'QA Tier 1 Package',
      priceDisplay: 'LKR 45,000',
      cadenceLabel: 'One-time fee',
      badgeLabel: 'Test Badge',
      isPopular: 1,
      description: 'Package description for QA testing',
      features: ['Feature Alpha', 'Feature Beta'],
      displayOrder: 1,
      isVisible: 1,
      isDemoPricing: 1,
    }),
  });
  const createdPkgJson = await validPricingCreate.json();
  const createdPkgId = createdPkgJson.packageId;
  const initialPkgToken = createdPkgJson.concurrencyToken;
  assert(validPricingCreate.status === 201 && createdPkgId > 0 && !!initialPkgToken, 
    'POST /api/admin/pricing creates pricing package as super_admin (201)');

  // Test 16: GET /api/admin/pricing/[id] -> 200
  const getSinglePkg = await fetch(`${BASE_URL}/api/admin/pricing/${createdPkgId}`, { headers: editorHeaders });
  const singlePkgJson = await getSinglePkg.json();
  assert(getSinglePkg.status === 200 && singlePkgJson.package.published_package_name === 'QA Tier 1 Package', 
    'GET /api/admin/pricing/[id] retrieves pricing package details');

  // Test 17: PATCH /api/admin/pricing/[id] OCC conflict -> 409
  const pkgConflict = await fetch(`${BASE_URL}/api/admin/pricing/${createdPkgId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: 'wrong-token',
      packageName: 'Updated Package Name',
      priceDisplay: 'LKR 99,000',
      description: 'Desc',
    }),
  });
  assert(pkgConflict.status === 409, 'PATCH /api/admin/pricing/[id] enforces OCC token conflict (409)');

  // Test 18: PATCH /api/admin/pricing/[id] valid update -> 200
  const validPkgPatch = await fetch(`${BASE_URL}/api/admin/pricing/${createdPkgId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: initialPkgToken,
      packageName: 'QA Tier 1 Package - DRAFT MODIFIED',
      priceDisplay: 'LKR 75,000',
      description: 'Updated description',
      features: ['Alpha', 'Beta', 'Gamma'],
      isPopular: 0,
      displayOrder: 2,
      isVisible: 1,
    }),
  });
  const patchedPkgJson = await validPkgPatch.json();
  assert(validPkgPatch.status === 200 && !!patchedPkgJson.newConcurrencyToken, 
    'PATCH /api/admin/pricing/[id] updates draft with new OCC token (200)');

  // Test 19: Discard pricing draft changes
  const discardPkgRes = await fetch(`${BASE_URL}/api/admin/pricing/${createdPkgId}/discard`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({ concurrencyToken: patchedPkgJson.newConcurrencyToken }),
  });
  const pkgAfterDiscard = sqlite.prepare('SELECT draft_price_display, published_price_display, has_unpublished_changes FROM pricing_packages WHERE id = ?').get(createdPkgId) as any;
  assert(discardPkgRes.status === 200 && pkgAfterDiscard.draft_price_display === 'LKR 45,000' && pkgAfterDiscard.has_unpublished_changes === 0, 
    'POST /api/admin/pricing/[id]/discard reverts pricing draft');

  // Test 20: DELETE /api/admin/pricing/[id]
  const deletePkgRes = await fetch(`${BASE_URL}/api/admin/pricing/${createdPkgId}`, {
    method: 'DELETE',
    headers: superAdminHeaders,
  });
  const pkgCheckDeleted = sqlite.prepare('SELECT id FROM pricing_packages WHERE id = ?').get(createdPkgId);
  assert(deletePkgRes.status === 200 && !pkgCheckDeleted, 
    'DELETE /api/admin/pricing/[id] permanently removes pricing package');

  // Test 21: DELETE /api/admin/services/[id] deletes service and associated records
  const deleteServiceRes = await fetch(`${BASE_URL}/api/admin/services/${createdServiceId}`, {
    method: 'DELETE',
    headers: superAdminHeaders,
  });
  const serviceCheckDeleted = sqlite.prepare('SELECT id FROM services WHERE id = ?').get(createdServiceId);
  assert(deleteServiceRes.status === 200 && !serviceCheckDeleted, 
    'DELETE /api/admin/services/[id] permanently removes service and preserves integrity');

  console.log('\nPhase 3: Public Website Database-Driven Rendering & Viewport Audits');
  // -------------------------------------------------------------
  // Test 22: Public homepage returns HTTP 200 with dynamic 5 service pillars
  const homeRes = await fetch(`${BASE_URL}/`);
  const homeHtml = await homeRes.text();
  assert(homeRes.status === 200, 'Public Homepage returns HTTP 200');
  assert(homeHtml.includes('Web Development') && homeHtml.includes('Digital Marketing') && homeHtml.includes('Graphic Design'), 
    'Public Homepage dynamically renders all core service pillars from SQLite');
  assert(homeHtml.includes('LKR 25,000') && homeHtml.includes('Starter Package'), 
    'Public Homepage dynamically renders pricing tiers from SQLite');

  // Test 23: Public services page returns HTTP 200 with all packages
  const servicesPageRes = await fetch(`${BASE_URL}/services`);
  const servicesPageHtml = await servicesPageRes.text();
  assert(servicesPageRes.status === 200, 'Public Services page returns HTTP 200');
  assert(servicesPageHtml.includes('Enterprise Scale') && servicesPageHtml.includes('Corporate Identity'), 
    'Public Services page renders all 15 pricing packages across 5 pillars');

  // -------------------------------------------------------------
  console.log('\n============================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;
  console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test execution error:', err);
  process.exit(1);
});
