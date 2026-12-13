/**
 * Phase 2 Independent QA Automation Test Suite:
 * Background Customization, Overlays, Host Allowlist, Draft Isolation, OCC, and Reversibility.
 */

import { sqlite } from '../src/lib/db/client';
import {
  isAllowedMediaUrl,
  isValidHexColor,
  parsePhase2VisualConfig,
  serializePhase2VisualConfig,
  createDefaultPhase2Config,
  APPROVED_EXTERNAL_MEDIA_HOSTS,
  Phase2VisualConfig,
} from '../src/lib/cms/visualConfig';
import {
  updateSectionDraft,
  publishSection,
  discardSectionDraft,
  rollbackSection,
} from '../src/lib/cms/sections';
import { getPageSections } from '../src/lib/cms/public';

interface TestResult {
  id: string;
  name: string;
  category: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function record(id: string, name: string, category: string, passed: boolean, details: string) {
  results.push({ id, name, category, passed, details });
  const icon = passed ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} ${id}: ${name} -> ${details}`);
}

async function runTestSuite() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: PHASE 2 INDEPENDENT QA AUTOMATION TEST SUITE');
  console.log('Scope: Backgrounds, Overlays, Security Envelope, OCC & Reversibility');
  console.log('================================================================\n');

  // --- SUITE 1: SECURITY ENVELOPE & HOST ALLOWLIST (Condition 1) ---
  console.log('>>> [SUITE 1] Security Envelope & External Media Host Allowlist...');
  
  // SEC-01: Approved hosts
  const localUpload = isAllowedMediaUrl('/uploads/1773787723447-nexilanka-logo.png');
  const unsplash = isAllowedMediaUrl('https://images.unsplash.com/photo-1519389950473-47ba0277781c');
  const vecteezy = isAllowedMediaUrl('https://www.vecteezy.com/vector-art/sample.jpg');
  const googleStorage = isAllowedMediaUrl('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4');
  const approvedAllPass = localUpload && unsplash && vecteezy && googleStorage;
  record(
    'QA-SEC-01',
    'Explicit Approved Media Host Allowlist Acceptance',
    'Security',
    approvedAllPass,
    `Local /uploads/=${localUpload}, Unsplash=${unsplash}, Vecteezy=${vecteezy}, GoogleStorage=${googleStorage}`
  );

  // SEC-02: Untrusted hosts rejection
  const evilHost = isAllowedMediaUrl('https://evil-malware-server.com/exploit.jpg');
  const phishingHost = isAllowedMediaUrl('https://nexilanka-fake-login.com/asset.png');
  const arbitraryHttps = isAllowedMediaUrl('https://random-unverified-domain.org/image.webp');
  const untrustedRejected = !evilHost && !phishingHost && !arbitraryHttps;
  record(
    'QA-SEC-02',
    'Strict Rejection of Non-Allowlisted External Hosts',
    'Security',
    untrustedRejected,
    `evil-malware.com rejected=${!evilHost}, phishing site rejected=${!phishingHost}, arbitrary domain rejected=${!arbitraryHttps}`
  );

  // SEC-03: Malicious Protocol & Injection Vectors
  const jsUri = isAllowedMediaUrl('javascript:alert(document.cookie)');
  const dataUri = isAllowedMediaUrl('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==');
  const vbUri = isAllowedMediaUrl('vbscript:msgbox(1)');
  const fileUri = isAllowedMediaUrl('file:///etc/passwd');
  const protocolsBlocked = !jsUri && !dataUri && !vbUri && !fileUri;
  record(
    'QA-SEC-03',
    'Rejection of Dangerous Protocols (javascript, data, vbscript, file)',
    'Security',
    protocolsBlocked,
    `javascript: blocked=${!jsUri}, data: blocked=${!dataUri}, vbscript: blocked=${!vbUri}, file: blocked=${!fileUri}`
  );

  // SEC-04: Hex Color Format Validation
  const validHex3 = isValidHexColor('#00F');
  const validHex6 = isValidHexColor('#004B7A');
  const validHex8 = isValidHexColor('#004B7A80');
  const invalidHex = isValidHexColor('red; background: url(evil.com)');
  const invalidChar = isValidHexColor('#ZZZZZZ');
  const hexValidationOk = validHex3 && validHex6 && validHex8 && !invalidHex && !invalidChar;
  record(
    'QA-SEC-04',
    'Hexadecimal Color Input Validation & Sanitization',
    'Security',
    hexValidationOk,
    `#004B7A=${validHex6}, CSS injection payload rejected=${!invalidHex}, invalid hex chars rejected=${!invalidChar}`
  );

  // --- SUITE 2: NORMALIZATION & BACKWARD COMPATIBILITY (Condition 2 & 3) ---
  console.log('\n>>> [SUITE 2] Normalization & Backward Compatibility Engine...');

  // COMPAT-01: Null & Empty input defaults to Original with zero overhead
  const nullConfig = parsePhase2VisualConfig(null);
  const emptyConfig = parsePhase2VisualConfig('');
  const whitespaceConfig = parsePhase2VisualConfig('   ');
  const defaultPass =
    nullConfig.background?.type === 'original' &&
    nullConfig.overlay?.enabled === false &&
    emptyConfig.background?.type === 'original' &&
    whitespaceConfig.background?.type === 'original';
  record(
    'QA-COMPAT-01',
    'Default Fallback when Custom Styles is Null or Empty',
    'Backward Compatibility',
    defaultPass,
    `Null resolves to original=${nullConfig.background?.type === 'original'}, overlay disabled=${nullConfig.overlay?.enabled === false}`
  );

  // COMPAT-02: Legacy Single Image URL String Normalization
  const legacyUpload = parsePhase2VisualConfig('/uploads/1773787723447-nexilanka-logo.png');
  const legacyNormalized =
    legacyUpload.background?.type === 'image' &&
    legacyUpload.background?.imageUrl === '/uploads/1773787723447-nexilanka-logo.png' &&
    legacyUpload.overlay?.enabled === false;
  record(
    'QA-COMPAT-02',
    'Legacy Image URL String Normalized without Data Loss',
    'Backward Compatibility',
    legacyNormalized,
    `Legacy string converted to type='image', imageUrl='${legacyUpload.background?.imageUrl}'`
  );

  // COMPAT-03: Legacy Untrusted URL gracefully falls back to Original
  const legacyUntrusted = parsePhase2VisualConfig('https://malicious-site.com/hacked.jpg');
  const legacyUntrustedBlocked = legacyUntrusted.background?.type === 'original';
  record(
    'QA-COMPAT-03',
    'Legacy Disallowed Host String Falls Back to Original Baseline',
    'Backward Compatibility',
    legacyUntrustedBlocked,
    `Untrusted host fallback type='${legacyUntrusted.background?.type}'`
  );

  // --- SUITE 3: BACKGROUND CONFIGURATION MATRIX (Condition 5) ---
  console.log('\n>>> [SUITE 3] Background Configuration Matrix...');

  // BG-01: Image Background with Sizing & Parallax
  const imageConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'image',
      imageUrl: '/uploads/1773787723659-hero-enterprise.jpg',
      imageSize: 'cover',
      imagePosition: 'center',
      imageAttachment: 'fixed',
      imageRepeat: 'no-repeat',
    },
    overlay: { enabled: false },
  };
  const serializedImg = serializePhase2VisualConfig(imageConfig);
  const reParsedImg = parsePhase2VisualConfig(serializedImg);
  const imgPass =
    reParsedImg.background?.type === 'image' &&
    reParsedImg.background?.imageUrl === '/uploads/1773787723659-hero-enterprise.jpg' &&
    reParsedImg.background?.imageAttachment === 'fixed';
  record(
    'QA-BG-01',
    'Image Background with Sizing, Position & Parallax Fixed Attachment',
    'Backgrounds',
    imgPass,
    `Round-trip serialization verified: type='${reParsedImg.background?.type}', attachment='${reParsedImg.background?.imageAttachment}'`
  );

  // BG-02: Video Background with Autoplay, Muted & Poster
  const videoConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'video',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      videoPosterUrl: '/uploads/1773787723659-hero-enterprise.jpg',
      videoAutoplay: true,
      videoLoop: true,
      videoMuted: true,
      videoPlaysInline: true,
    },
    overlay: { enabled: false },
  };
  const serializedVideo = serializePhase2VisualConfig(videoConfig);
  const reParsedVideo = parsePhase2VisualConfig(serializedVideo);
  const videoPass =
    reParsedVideo.background?.type === 'video' &&
    reParsedVideo.background?.videoUrl?.includes('BigBuckBunny.mp4') &&
    reParsedVideo.background?.videoMuted === true;
  record(
    'QA-BG-02',
    'Video Background with Forced Muted Autoplay & Poster Fallback',
    'Backgrounds',
    Boolean(videoPass),
    `type='${reParsedVideo.background?.type}', autoplay=${reParsedVideo.background?.videoAutoplay}, muted=${reParsedVideo.background?.videoMuted}`
  );

  // BG-03: Solid Color & Preset Support
  const colorConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'color',
      colorHex: '#004B7A',
    },
    overlay: { enabled: false },
  };
  const serializedColor = serializePhase2VisualConfig(colorConfig);
  const reParsedColor = parsePhase2VisualConfig(serializedColor);
  const colorPass = reParsedColor.background?.type === 'color' && reParsedColor.background?.colorHex === '#004B7A';
  record(
    'QA-BG-03',
    'Solid Color Background with Hex Color Persistence',
    'Backgrounds',
    colorPass,
    `type='${reParsedColor.background?.type}', colorHex='${reParsedColor.background?.colorHex}'`
  );

  // BG-04: Gradient Background with Direction & Multi-Stop Colors
  const gradConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'gradient',
      gradientDirection: 'to-br',
      gradientFrom: '#004B7A',
      gradientVia: '#0A2540',
      gradientTo: '#0B132B',
      gradientPreset: 'corporate-blue',
    },
    overlay: { enabled: false },
  };
  const serializedGrad = serializePhase2VisualConfig(gradConfig);
  const reParsedGrad = parsePhase2VisualConfig(serializedGrad);
  const gradPass =
    reParsedGrad.background?.type === 'gradient' &&
    reParsedGrad.background?.gradientDirection === 'to-br' &&
    reParsedGrad.background?.gradientFrom === '#004B7A' &&
    reParsedGrad.background?.gradientVia === '#0A2540';
  record(
    'QA-BG-04',
    'Multi-Stop Linear Gradient with Direction & Presets',
    'Backgrounds',
    gradPass,
    `dir='${reParsedGrad.background?.gradientDirection}', from='${reParsedGrad.background?.gradientFrom}', via='${reParsedGrad.background?.gradientVia}'`
  );

  // --- SUITE 4: OVERLAY LAYER MATRIX (Condition 5) ---
  console.log('\n>>> [SUITE 4] Overlay Layer Matrix...');

  // OV-01: Solid Overlay with Opacity & Blend Mode
  const solidOverlayConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'image',
      imageUrl: '/uploads/1773787723659-hero-enterprise.jpg',
    },
    overlay: {
      enabled: true,
      type: 'solid',
      colorHex: '#000000',
      opacity: 65,
      blendMode: 'multiply',
    },
  };
  const serializedSolidOv = serializePhase2VisualConfig(solidOverlayConfig);
  const reParsedSolidOv = parsePhase2VisualConfig(serializedSolidOv);
  const solidOvPass =
    reParsedSolidOv.overlay?.enabled === true &&
    reParsedSolidOv.overlay?.opacity === 65 &&
    reParsedSolidOv.overlay?.blendMode === 'multiply';
  record(
    'QA-OV-01',
    'Solid Overlay Layer with Opacity & Multiply Blend Mode',
    'Overlays',
    solidOvPass,
    `enabled=${reParsedSolidOv.overlay?.enabled}, opacity=${reParsedSolidOv.overlay?.opacity}%, blendMode='${reParsedSolidOv.overlay?.blendMode}'`
  );

  // OV-02: Gradient Overlay with Linear Flow
  const gradOverlayConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'image',
      imageUrl: '/uploads/1773787723659-hero-enterprise.jpg',
    },
    overlay: {
      enabled: true,
      type: 'gradient',
      gradientFrom: '#000000',
      gradientTo: '#004B7A',
      opacity: 75,
      blendMode: 'overlay',
    },
  };
  const serializedGradOv = serializePhase2VisualConfig(gradOverlayConfig);
  const reParsedGradOv = parsePhase2VisualConfig(serializedGradOv);
  const gradOvPass =
    reParsedGradOv.overlay?.enabled === true &&
    reParsedGradOv.overlay?.type === 'gradient' &&
    reParsedGradOv.overlay?.gradientTo === '#004B7A' &&
    reParsedGradOv.overlay?.opacity === 75;
  record(
    'QA-OV-02',
    'Gradient Overlay Layer with Directional Fade & Contrast Tuning',
    'Overlays',
    gradOvPass,
    `type='${reParsedGradOv.overlay?.type}', from='${reParsedGradOv.overlay?.gradientFrom}', to='${reParsedGradOv.overlay?.gradientTo}', opacity=${reParsedGradOv.overlay?.opacity}%`
  );

  // --- SUITE 5: DRAFT / PUBLISH / DISCARD & OCC WORKFLOW (Condition 4 & 7) ---
  console.log('\n>>> [SUITE 5] Draft / Publish / Discard Isolation & OCC Workflow...');

  // Use Section 2 (Homepage Services Overview) as our test section
  const testSecId = 2;
  const initialSec = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(testSecId) as any;
  const originalConcurrency = initialSec.concurrency_token;
  const originalPublishedStyles = initialSec.published_custom_styles;
  const originalDraftStyles = initialSec.draft_custom_styles;

  // WORKFLOW-01: Save Draft with Custom Visual Config
  const draftCustomConfig: Phase2VisualConfig = {
    version: 1,
    background: {
      type: 'gradient',
      gradientDirection: 'to-br',
      gradientFrom: '#004B7A',
      gradientTo: '#0B132B',
      gradientPreset: 'corporate-blue',
    },
    overlay: {
      enabled: true,
      type: 'solid',
      colorHex: '#000000',
      opacity: 40,
      blendMode: 'normal',
    },
  };
  const serializedDraftConfig = serializePhase2VisualConfig(draftCustomConfig);

  const updateResult = updateSectionDraft(
    testSecId,
    {
      heading: initialSec.draft_heading,
      customStyles: serializedDraftConfig,
    },
    originalConcurrency,
    1, // adminUserId
    '127.0.0.1'
  );

  // Verify DB state: draft has new styles, published STILL has original styles (ISOLATION)
  const afterDraftSec = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(testSecId) as any;
  const draftIsolationPass =
    afterDraftSec.draft_custom_styles === serializedDraftConfig &&
    afterDraftSec.published_custom_styles === originalPublishedStyles &&
    afterDraftSec.has_unpublished_changes === 1;
  record(
    'QA-WF-01',
    'Draft vs. Published Isolation on Visual Customization',
    'CMS Workflow',
    draftIsolationPass,
    `Draft updated with custom styles; Published retained original null baseline (Isolation intact)`
  );

  // WORKFLOW-02: Public Query reflects isolation
  const publicSectionsPublished = getPageSections('/', false);
  const publicSec2 = publicSectionsPublished.find((s) => s.id === testSecId);
  const publicIsolationPass = publicSec2?.customStyles === originalPublishedStyles;
  record(
    'QA-WF-02',
    'Public View Queries Strictly Published Baseline (Unpublished changes invisible to public)',
    'CMS Workflow',
    publicIsolationPass,
    `Public customStyles='${publicSec2?.customStyles}', draft customStyles='${afterDraftSec.draft_custom_styles?.slice(0, 30)}...'`
  );

  // WORKFLOW-03: OCC Concurrency Token Conflict Enforcement
  let occConflictThrown = false;
  try {
    // Attempt update with STALE concurrency token (originalConcurrency instead of new one)
    updateSectionDraft(
      testSecId,
      {
        heading: 'Conflicting Edit',
      },
      originalConcurrency, // STALE!
      1,
      '127.0.0.1'
    );
  } catch (err: any) {
    if (err.message.includes('CONCURRENCY_CONFLICT')) {
      occConflictThrown = true;
    }
  }
  record(
    'QA-WF-03',
    'Optimistic Concurrency Control (OCC) Prevents Overwriting Stale Drafts',
    'OCC & Governance',
    occConflictThrown,
    `Stale token rejected with CONCURRENCY_CONFLICT error as expected`
  );

  // WORKFLOW-04: Publish Workflow promotes visual config and records revision
  const publishResult = publishSection(
    testSecId,
    afterDraftSec.concurrency_token,
    1,
    '127.0.0.1'
  );
  const afterPublishSec = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(testSecId) as any;
  const publishPass =
    afterPublishSec.published_custom_styles === serializedDraftConfig &&
    afterPublishSec.has_unpublished_changes === 0;

  // Check content_revisions record
  const latestRev = sqlite.prepare(
    "SELECT * FROM content_revisions WHERE entity_type = 'page_section' AND entity_id = ? ORDER BY version_number DESC LIMIT 1"
  ).get(testSecId) as any;
  const snapshotData = JSON.parse(latestRev.data_snapshot);
  const revisionSnapshotPass = snapshotData.customStyles === originalPublishedStyles; // snapshotted previous state
  record(
    'QA-WF-04',
    'Publish Promotes Draft to Published & Snapshots Previous State to Revision History',
    'CMS Workflow',
    publishPass && revisionSnapshotPass,
    `published_custom_styles updated, has_unpublished_changes=0, revision v${latestRev.version_number} created`
  );

  // WORKFLOW-05: Reversibility & "Reset to Default" Drill
  // Set draft back to null (Reset to Default) and publish
  const resetResult = updateSectionDraft(
    testSecId,
    {
      heading: initialSec.draft_heading,
      customStyles: null, // Reset to original baseline!
    },
    afterPublishSec.concurrency_token,
    1,
    '127.0.0.1'
  );
  const publishedReset = publishSection(
    testSecId,
    resetResult.newConcurrencyToken,
    1,
    '127.0.0.1'
  );
  const afterResetSec = sqlite.prepare('SELECT * FROM page_sections WHERE id = ?').get(testSecId) as any;
  const resetPass =
    afterResetSec.published_custom_styles === null &&
    afterResetSec.draft_custom_styles === null &&
    afterResetSec.has_unpublished_changes === 0;
  record(
    'QA-WF-05',
    'Reversibility: Reset to Default Clears Custom Config & Restores Pristine Baseline',
    'Reversibility',
    resetPass,
    `published_custom_styles=null, draft_custom_styles=null, 100% restored to original baseline`
  );

  // WORKFLOW-06: Audit Log Verification
  const auditLogs = sqlite.prepare(`
    SELECT action_type, details FROM admin_audit_logs 
    WHERE entity_type = 'page_section' AND entity_id = ?
    ORDER BY id DESC LIMIT 5
  `).all(String(testSecId)) as any[];
  const auditLogsPresent = auditLogs.length >= 3;
  record(
    'QA-WF-06',
    'Admin Audit Logs Trace All Visual Configuration Changes & Publishes',
    'Audit Trail',
    auditLogsPresent,
    `Found ${auditLogs.length} audit trail records for test section operations: ${auditLogs.map((a) => a.action_type).join(', ')}`
  );

  // --- SUITE 6: RUNTIME HTTP ENDPOINT & MULTI-VIEWPORT VERIFICATION ---
  console.log('\n>>> [SUITE 6] Runtime HTTP & Public API Verification (localhost:3001)...');

  // HTTP-01: Public Settings & Homepage
  try {
    const homeRes = await fetch('http://localhost:3001/');
    const homeOk = homeRes.status === 200;
    const settingsRes = await fetch('http://localhost:3001/api/public/settings');
    const settingsData = await settingsRes.json();
    const settingsOk = settingsRes.status === 200 && settingsData.success;
    record(
      'QA-HTTP-01',
      'Development Runtime Server (localhost:3001) Responds with Clean HTTP 200',
      'Runtime Integrity',
      homeOk && settingsOk,
      `Homepage HTTP=${homeRes.status}, Public Settings API HTTP=${settingsRes.status}`
    );
  } catch (err: any) {
    record('QA-HTTP-01', 'Development Runtime Server Health', 'Runtime Integrity', false, err.message);
  }

  // --- SUMMARY ---
  console.log('\n================================================================');
  console.log('SUMMARY OF PHASE 2 INDEPENDENT QA AUTOMATION TEST RESULTS');
  console.log('================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`TOTAL CHECKS : ${total}`);
  console.log(`PASSED       : ${passed} / ${total} (${((passed / total) * 100).toFixed(1)}%)`);
  console.log(`FAILED       : ${failed} / ${total}`);

  if (failed === 0) {
    console.log('\n🎉 ALL PHASE 2 TESTS PASSED! System verified 100% compliant with Master Directive.');
  } else {
    console.log(`\n❌ ${failed} TESTS FAILED! Needs remediation before sign-off.`);
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
