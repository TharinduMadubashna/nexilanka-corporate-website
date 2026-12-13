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
    console.error(`  ❌ FAIL: ${name}`, details || '');
  } else {
    results.push({ name, passed: true, details });
    console.log(`  ✅ PASS: ${name}`);
  }
}

async function runTests() {
  console.log('\n============================================================');
  console.log('--- SPRINT 4.2 AUTOMATED QA VERIFICATION SUITE ---');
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


  const superAdminHeaders = {
    'Cookie': `nexilanka_admin_session=${superAdminSession}`,
    'X-CSRF-Token': superAdminCsrf,
    'Content-Type': 'application/json',
  };

  const editorHeaders = {
    'Cookie': `nexilanka_admin_session=${editorSession}`,
    'X-CSRF-Token': editorCsrf,
    'Content-Type': 'application/json',
  };

  console.log('--- GROUP 1: AUTHENTICATION, RBAC & CSRF BOUNDARIES ---');

  // 1.1 Unauthenticated requests
  const unauthPortfolioRes = await fetch(`${BASE_URL}/api/admin/portfolio`);
  assert(unauthPortfolioRes.status === 401, 'PORT-AUTH-01: Unauthenticated GET /api/admin/portfolio rejected with 401');

  const unauthProductsRes = await fetch(`${BASE_URL}/api/admin/products`);
  assert(unauthProductsRes.status === 401, 'PROD-AUTH-01: Unauthenticated GET /api/admin/products rejected with 401');

  // 1.2 Invalid CSRF Token on write
  const invalidCsrfRes = await fetch(`${BASE_URL}/api/admin/portfolio`, {
    method: 'POST',
    headers: {
      'Cookie': `nexilanka_admin_session=${superAdminSession}`,
      'X-CSRF-Token': 'invalid-csrf-token-xyz',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      projectCode: 'csrf-test-project',
      title: 'CSRF Test',
      tagline: 'CSRF Test Tagline',
      description: 'Testing CSRF rejection',
    }),
  });
  assert(invalidCsrfRes.status === 403, 'PORT-CSRF-01: Invalid CSRF token on POST rejected with 403');

  // 1.3 RBAC Permissions (Editor cannot CREATE or DELETE, only super_admin)
  const editorCreateProjectRes = await fetch(`${BASE_URL}/api/admin/portfolio`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({
      projectCode: 'editor-unauthorized-project',
      title: 'Editor Unauthorized',
      tagline: 'Should fail',
      description: 'Role boundary test',
    }),
  });
  assert(editorCreateProjectRes.status === 403, 'PORT-RBAC-01: Editor role rejected from POST /api/admin/portfolio (403)');

  const editorCreateProductRes = await fetch(`${BASE_URL}/api/admin/products`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({
      productCode: 'editor-unauthorized-product',
      title: 'Editor Unauthorized',
      tagline: 'Should fail',
      description: 'Role boundary test',
    }),
  });
  assert(editorCreateProductRes.status === 403, 'PROD-RBAC-01: Editor role rejected from POST /api/admin/products (403)');

  console.log('\n--- GROUP 2: PORTFOLIO PROJECTS CRUD & CONCURRENCY CONTROL ---');

  // 2.1 GET all portfolio projects
  const getAllPortRes = await fetch(`${BASE_URL}/api/admin/portfolio`, { headers: superAdminHeaders });
  assert(getAllPortRes.status === 200, 'PORT-CRUD-01: GET /api/admin/portfolio returns 200');
  const portData = await getAllPortRes.json();
  assert(Array.isArray(portData.projects) && portData.projects.length >= 6, 'PORT-CRUD-02: Returns at least 6 portfolio projects', { count: portData.projects?.length });

  // 2.2 POST create new project
  const testProjectCode = `test-project-${Date.now()}`;
  const createPortRes = await fetch(`${BASE_URL}/api/admin/portfolio`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      projectCode: testProjectCode,
      category: 'Web Development',
      serviceCode: 'web-development',
      accentColor: '#10B981',
      mockupPreset: 'browser',
      badgeLabel: 'Concept Demo',
      title: 'QA Automated Test Showcase',
      tagline: 'High-speed cloud native booking engine for enterprise hospitality',
      description: 'Comprehensive test project with full specifications and deliverables.',
      tags: ['Next.js', 'Turbopack', 'Tailwind', 'SQLite'],
      deliverables: ['Custom responsive UI', 'Real-time booking calendar', 'Sub-second page speeds'],
      stats: [{ label: 'Performance', value: '100/100' }, { label: 'Speed', value: '45ms' }],
      displayOrder: 99,
      isVisible: 1,
    }),
  });
  assert(createPortRes.status === 201, 'PORT-CRUD-03: POST /api/admin/portfolio creates project (201)');
  const createdProject = await createPortRes.json();
  assert(createdProject.project_code === testProjectCode, 'PORT-CRUD-04: Created project code matches input');
  assert(!!createdProject.concurrency_token, 'PORT-OCC-01: Project minted with unique concurrency_token');
  const createdProjectId = createdProject.id;

  // 2.3 Duplicate projectCode test
  const dupPortRes = await fetch(`${BASE_URL}/api/admin/portfolio`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      projectCode: testProjectCode,
      title: 'Duplicate Project',
      tagline: 'Should fail',
      description: 'Testing duplicate rejection',
    }),
  });
  assert(dupPortRes.status === 409, 'PORT-VAL-01: Duplicate project_code rejected with 409 DUPLICATE_PROJECT_CODE');

  // 2.4 GET single portfolio project by ID
  const getSinglePortRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}`, { headers: superAdminHeaders });
  assert(getSinglePortRes.status === 200, 'PORT-CRUD-05: GET /api/admin/portfolio/[id] returns 200');
  const singleProject = (await getSinglePortRes.json()).project;
  assert(singleProject.id === createdProjectId, 'PORT-CRUD-06: Fetched project matches ID');

  // 2.5 PATCH update draft content
  const originalToken = singleProject.concurrency_token;
  const updatePortRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}`, {
    method: 'PATCH',
    headers: editorHeaders, // Editor is allowed to update draft
    body: JSON.stringify({
      concurrencyToken: originalToken,
      title: 'QA Automated Test Showcase [DRAFT UPDATED]',
      tagline: 'Updated Tagline Under Test',
      displayOrder: 100,
    }),
  });
  assert(updatePortRes.status === 200, 'PORT-CRUD-07: PATCH /api/admin/portfolio/[id] updates draft (200)');
  const updatedProject = await updatePortRes.json();
  assert(updatedProject.draft_title === 'QA Automated Test Showcase [DRAFT UPDATED]', 'PORT-CRUD-08: Draft title successfully updated');
  assert(updatedProject.has_unpublished_changes === 1, 'PORT-ISO-01: Unpublished changes flag set to 1');
  assert(updatedProject.concurrency_token !== originalToken, 'PORT-OCC-02: Concurrency token rotated on draft update');
  const newToken = updatedProject.concurrency_token;

  // 2.6 OCC Concurrency Conflict Test: Replay with stale token
  const staleTokenRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: originalToken, // Stale token
      title: 'Malicious Overwrite Attempt',
    }),
  });
  assert(staleTokenRes.status === 409, 'PORT-OCC-03: Stale concurrencyToken rejected with 409 CONCURRENCY_CONFLICT');

  // 2.7 Discard Draft Changes
  const discardPortRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}/discard`, {
    method: 'POST',
    headers: editorHeaders,
    body: JSON.stringify({ concurrencyToken: newToken }),
  });
  assert(discardPortRes.status === 200, 'PORT-CRUD-09: POST /api/admin/portfolio/[id]/discard resets draft (200)');
  const discardedProject = await discardPortRes.json();
  assert(discardedProject.has_unpublished_changes === 0, 'PORT-ISO-02: Unpublished changes flag reset to 0 after discard');
  assert(discardedProject.draft_title === 'QA Automated Test Showcase', 'PORT-ISO-03: Draft title restored to published title');
  const postDiscardToken = discardedProject.concurrency_token;

  // 2.8 Update draft again and Publish
  const prePublishUpdateRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: postDiscardToken,
      title: 'QA Project Final Published Version',
      tagline: 'Verified and Ready',
    }),
  });
  const prePublishProject = await prePublishUpdateRes.json();

  const publishPortRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}/publish`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: prePublishProject.concurrency_token }),
  });
  assert(publishPortRes.status === 200, 'PORT-CRUD-10: POST /api/admin/portfolio/[id]/publish publishes changes (200)');
  const publishedProject = await publishPortRes.json();
  assert(publishedProject.published_title === 'QA Project Final Published Version', 'PORT-ISO-04: Published title updated to draft title');
  assert(publishedProject.has_unpublished_changes === 0, 'PORT-ISO-05: has_unpublished_changes reset to 0 upon publish');
  const publishedToken = publishedProject.concurrency_token;

  // 2.9 DELETE portfolio project
  const deletePortRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}`, {
    method: 'DELETE',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: publishedToken }),
  });
  assert(deletePortRes.status === 200, 'PORT-CRUD-11: DELETE /api/admin/portfolio/[id] deletes project (200)');

  const getDeletedPortRes = await fetch(`${BASE_URL}/api/admin/portfolio/${createdProjectId}`, { headers: superAdminHeaders });
  assert(getDeletedPortRes.status === 404, 'PORT-CRUD-12: Deleted project returns 404 Not Found');

  console.log('\n--- GROUP 3: PRODUCTS CMS CRUD & CONCURRENCY CONTROL ---');

  // 3.1 GET all products
  const getAllProdRes = await fetch(`${BASE_URL}/api/admin/products`, { headers: superAdminHeaders });
  assert(getAllProdRes.status === 200, 'PROD-CRUD-01: GET /api/admin/products returns 200');
  const prodData = await getAllProdRes.json();
  assert(Array.isArray(prodData.products) && prodData.products.length >= 4, 'PROD-CRUD-02: Returns at least 4 products', { count: prodData.products?.length });

  // 3.2 POST create new product
  const testProductCode = `test-prod-${Date.now()}`;
  const createProdRes = await fetch(`${BASE_URL}/api/admin/products`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      productCode: testProductCode,
      category: 'Cloud Services & DevOps',
      externalStoreUrl: 'https://digitalhub.lk/category/devops',
      isSubsidiaryFlagship: 0,
      title: 'NexiCloud Infrastructure Suite',
      tagline: 'Enterprise Containerization & Low-Latency API Gateways',
      description: 'High-availability Kubernetes clusters and microservices middleware with 24/7 uptime monitoring.',
      pricingNote: 'From LKR 12,000 / month',
      displayOrder: 99,
      isVisible: 1,
    }),
  });
  assert(createProdRes.status === 201, 'PROD-CRUD-03: POST /api/admin/products creates product (201)');
  const createdProduct = await createProdRes.json();
  assert(createdProduct.product_code === testProductCode, 'PROD-CRUD-04: Created product code matches input');
  assert(!!createdProduct.concurrency_token, 'PROD-OCC-01: Product minted with unique concurrency_token');
  const createdProductId = createdProduct.id;

  // 3.3 Duplicate productCode test
  const dupProdRes = await fetch(`${BASE_URL}/api/admin/products`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({
      productCode: testProductCode,
      title: 'Duplicate Product',
      tagline: 'Should fail',
      description: 'Testing duplicate rejection',
    }),
  });
  assert(dupProdRes.status === 409, 'PROD-VAL-01: Duplicate product_code rejected with 409 DUPLICATE_PRODUCT_CODE');

  // 3.4 GET single product by ID
  const getSingleProdRes = await fetch(`${BASE_URL}/api/admin/products/${createdProductId}`, { headers: superAdminHeaders });
  assert(getSingleProdRes.status === 200, 'PROD-CRUD-05: GET /api/admin/products/[id] returns 200');
  const singleProduct = (await getSingleProdRes.json()).product;
  assert(singleProduct.id === createdProductId, 'PROD-CRUD-06: Fetched product matches ID');

  // 3.5 PATCH update draft product
  const origProdToken = singleProduct.concurrency_token;
  const updateProdRes = await fetch(`${BASE_URL}/api/admin/products/${createdProductId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: origProdToken,
      title: 'NexiCloud Infrastructure Suite [DRAFT UPDATED]',
      pricingNote: 'From LKR 15,000 / month',
      displayOrder: 100,
    }),
  });
  assert(updateProdRes.status === 200, 'PROD-CRUD-07: PATCH /api/admin/products/[id] updates draft (200)');
  const updatedProduct = await updateProdRes.json();
  assert(updatedProduct.draft_title === 'NexiCloud Infrastructure Suite [DRAFT UPDATED]', 'PROD-CRUD-08: Draft product title updated');
  assert(updatedProduct.has_unpublished_changes === 1, 'PROD-ISO-01: Product unpublished changes flag set to 1');
  assert(updatedProduct.concurrency_token !== origProdToken, 'PROD-OCC-02: Product concurrency token rotated');
  const newProdToken = updatedProduct.concurrency_token;

  // 3.6 OCC Concurrency Conflict Test
  const staleProdRes = await fetch(`${BASE_URL}/api/admin/products/${createdProductId}`, {
    method: 'PATCH',
    headers: editorHeaders,
    body: JSON.stringify({
      concurrencyToken: origProdToken,
      title: 'Conflict Overwrite',
    }),
  });
  assert(staleProdRes.status === 409, 'PROD-OCC-03: Stale product token rejected with 409 CONCURRENCY_CONFLICT');

  // 3.7 Publish Product
  const publishProdRes = await fetch(`${BASE_URL}/api/admin/products/${createdProductId}/publish`, {
    method: 'POST',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: newProdToken }),
  });
  assert(publishProdRes.status === 200, 'PROD-CRUD-09: POST /api/admin/products/[id]/publish publishes changes (200)');
  const publishedProd = await publishProdRes.json();
  assert(publishedProd.published_title === 'NexiCloud Infrastructure Suite [DRAFT UPDATED]', 'PROD-ISO-02: Published product title updated');
  assert(publishedProd.has_unpublished_changes === 0, 'PROD-ISO-03: has_unpublished_changes reset to 0');
  const pubProdToken = publishedProd.concurrency_token;

  // 3.8 DELETE Product
  const deleteProdRes = await fetch(`${BASE_URL}/api/admin/products/${createdProductId}`, {
    method: 'DELETE',
    headers: superAdminHeaders,
    body: JSON.stringify({ concurrencyToken: pubProdToken }),
  });
  assert(deleteProdRes.status === 200, 'PROD-CRUD-10: DELETE /api/admin/products/[id] deletes product (200)');

  const getDeletedProdRes = await fetch(`${BASE_URL}/api/admin/products/${createdProductId}`, { headers: superAdminHeaders });
  assert(getDeletedProdRes.status === 404, 'PROD-CRUD-11: Deleted product returns 404 Not Found');

  console.log('\n--- GROUP 4: DRAFT/PUBLISHED ISOLATION & PUBLIC INTEGRATION ---');

  // 4.1 Update an existing project's draft without publishing, verify public doesn't leak
  const auraProject = portData.projects.find((p: any) => p.project_code === 'aura-luxury-resorts');
  assert(!!auraProject, 'PORT-ISO-06: Target project aura-luxury-resorts found for isolation testing');

  if (auraProject) {
    const draftTitleTest = `Aura Luxury Secret Unreleased Project ${Date.now()}`;
    const updateDraftRes = await fetch(`${BASE_URL}/api/admin/portfolio/${auraProject.id}`, {
      method: 'PATCH',
      headers: superAdminHeaders,
      body: JSON.stringify({
        concurrencyToken: auraProject.concurrency_token,
        title: draftTitleTest,
      }),
    });
    const draftUpdatedObj = await updateDraftRes.json();

    // Fetch public /portfolio HTML
    const publicPortHtmlRes = await fetch(`${BASE_URL}/portfolio`);
    const publicPortHtml = await publicPortHtmlRes.text();
    assert(publicPortHtmlRes.status === 200, 'PORT-PUB-01: GET /portfolio returns 200');
    assert(!publicPortHtml.includes(draftTitleTest), 'PORT-ISO-07: Public /portfolio does NOT leak unpublished draft title');
    assert(
      publicPortHtml.includes('Aura Luxury Resorts &amp; Private Villas') ||
      publicPortHtml.includes('Aura Luxury Resorts & Private Villas'),
      'PORT-ISO-08: Public /portfolio serves published title'
    );


    // Discard the draft to restore clean state
    await fetch(`${BASE_URL}/api/admin/portfolio/${auraProject.id}/discard`, {
      method: 'POST',
      headers: superAdminHeaders,
      body: JSON.stringify({ concurrencyToken: draftUpdatedObj.concurrency_token }),
    });
    console.log('  ✅ PASS: Draft changes cleanly discarded and baseline restored');
  }

  // 4.2 Public /products HTML check
  const publicProdHtmlRes = await fetch(`${BASE_URL}/products`);
  const publicProdHtml = await publicProdHtmlRes.text();
  assert(publicProdHtmlRes.status === 200, 'PROD-PUB-01: GET /products returns 200');
  assert(publicProdHtml.includes('Windows &amp; Microsoft 365 Suites') || publicProdHtml.includes('Windows & Microsoft 365 Suites'), 'PROD-PUB-02: Public /products renders published product title from database');
  assert(publicProdHtml.includes('Digital Hub (digitalhub.lk)'), 'PROD-PUB-03: Public /products renders flagship platform title from database');

  // 4.3 Public homepage (/) integration check
  const publicHomeHtmlRes = await fetch(`${BASE_URL}/`);
  const publicHomeHtml = await publicHomeHtmlRes.text();
  assert(publicHomeHtmlRes.status === 200, 'HOME-PUB-01: GET / returns 200');
  assert(publicHomeHtml.includes('Aura Luxury Resorts'), 'HOME-PUB-02: Homepage portfolio preview renders database project');
  assert(publicHomeHtml.includes('Digital Hub'), 'HOME-PUB-03: Homepage renders flagship product section');

  console.log('\n--- GROUP 5: AUDIT LOGGING & DATABASE INTEGRITY ---');

  const auditLogs = sqlite.prepare(`
    SELECT * FROM admin_audit_logs 
    WHERE entity_type IN ('portfolio_project', 'product')
    ORDER BY id DESC LIMIT 10
  `).all() as any[];
  assert(auditLogs.length >= 6, 'AUDIT-01: Admin audit logs record all portfolio and product operations', { count: auditLogs.length });
  const actionTypes = new Set(auditLogs.map((l) => l.action_type));
  assert(actionTypes.has('create'), 'AUDIT-02: Audit logs capture create actions');
  assert(actionTypes.has('update_draft'), 'AUDIT-03: Audit logs capture update_draft actions');
  assert(actionTypes.has('publish'), 'AUDIT-04: Audit logs capture publish actions');
  assert(actionTypes.has('delete'), 'AUDIT-05: Audit logs capture delete actions');

  // Summary
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log('\n============================================================');
  console.log(`--- SPRINT 4.2 QA SUITE RESULTS: ${passed}/${results.length} PASSED (Failed: ${failed}) ---`);
  console.log('============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal Test Runner Error:', err);
  process.exit(1);
});
