/**
 * Phase 3 Independent QA Automation Test Suite:
 * Media Presentation Components, Responsive Layout Variations, Security Envelope, OCC & Reversibility.
 */

import { sqlite } from '../src/lib/db/client';
import {
  isAllowedMediaUrl,
  parseVisualConfig,
  serializeVisualConfig,
  createDefaultVisualConfig,
  APPROVED_EXTERNAL_MEDIA_HOSTS,
  VisualCustomizationConfig,
  LayoutVariant,
  MediaConfig,
} from '../src/lib/cms/visualConfig';
import {
  updateSectionDraft,
  publishSection,
  discardSectionDraft,
  rollbackSection,
} from '../src/lib/cms/sections';
import { getPageSections } from '../src/lib/cms/public';
import fs from 'fs';
import path from 'path';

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

async function runPhase3TestSuite() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: PHASE 3 INDEPENDENT QA AUTOMATION TEST SUITE');
  console.log('Scope: Media Components, 11 Layouts, Security Envelope, OCC & Reversibility');
  console.log('================================================================\n');

  // --- SUITE 1: SCHEMA NORMALIZATION & INVARIANT DEFAULTS ---
  console.log('>>> [SUITE 1] Schema Normalization & Default Invariant Verification...');

  // SCH-01: Default Invariants
  const defaultCfg = createDefaultVisualConfig();
  const defaultPass =
    defaultCfg.version === 1 &&
    defaultCfg.background?.type === 'original' &&
    defaultCfg.overlay?.enabled === false &&
    defaultCfg.media?.type === 'none' &&
    defaultCfg.layout?.variant === 'existing';
  record(
    'QA-P3-SCH-01',
    'Schema Default Invariant (Untouched Defaults: Layout=existing, Media=none)',
    'Schema',
    defaultPass,
    `version=${defaultCfg.version}, bg=${defaultCfg.background?.type}, layout=${defaultCfg.layout?.variant}, media=${defaultCfg.media?.type}`
  );

  // SCH-02: All 11 Layout Variants Parsed and Preserved
  const allLayouts: LayoutVariant[] = [
    'existing',
    'content_left_media_right',
    'content_right_media_left',
    'content_above_media_below',
    'media_above_content_below',
    'media_background_content_overlay',
    'split_50_50',
    'split_60_40',
    'split_40_60',
    'card_grid',
    'full_width_banner',
    'compact_row',
  ];

  let layoutsPass = true;
  for (const variant of allLayouts) {
    const rawJson = JSON.stringify({ version: 1, layout: { variant } });
    const parsed = parseVisualConfig(rawJson);
    if (parsed.layout?.variant !== variant) {
      layoutsPass = false;
      break;
    }
  }
  record(
    'QA-P3-SCH-02',
    'All 11 Responsive Layout Variations Normalization & Round-Trip Parsing',
    'Layout',
    layoutsPass,
    `Verified ${allLayouts.length} layout variants correctly parsed without loss`
  );

  // SCH-03: Invalid Layout Fallback to 'existing'
  const invalidLayout = parseVisualConfig(JSON.stringify({ version: 1, layout: { variant: 'unsupported_crazy_layout' } }));
  const invalidLayoutHandled = invalidLayout.layout?.variant === 'existing';
  record(
    'QA-P3-SCH-03',
    'Unknown / Invalid Layout Graceful Fallback to untouched "existing"',
    'Layout',
    invalidLayoutHandled,
    `Invalid variant reverted to ${invalidLayout.layout?.variant}`
  );

  // --- SUITE 2: SECURITY ENVELOPE & ALLOWLIST ENFORCEMENT ---
  console.log('\n>>> [SUITE 2] Security Envelope & Media Allowlist Enforcement...');

  // SEC-01: Single Image Allowlist Enforcement
  const singleImageGood = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'image',
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f',
    },
  }));
  const singleImageBad = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'image',
      imageUrl: 'https://malicious-external-payload.com/hacked.jpg',
    },
  }));
  const singleImagePass =
    Boolean(singleImageGood.media?.imageUrl) &&
    singleImageBad.media?.imageUrl === undefined;
  record(
    'QA-P3-SEC-01',
    'Single Image Component Host Allowlist Enforcement',
    'Security',
    singleImagePass,
    `Approved host retained: ${Boolean(singleImageGood.media?.imageUrl)}, Malicious host dropped: ${singleImageBad.media?.imageUrl === undefined}`
  );

  // SEC-02: Gallery Array Item Sanitization
  const galleryMixed = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'gallery',
      galleryItems: [
        { url: '/uploads/portfolio-1.webp', alt: 'Local Upload' },
        { url: 'https://evil-phishing.org/steal.png', alt: 'Attacker URL' },
        { url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d', alt: 'Unsplash Approved' },
      ],
    },
  }));
  const galleryItems = galleryMixed.media?.galleryItems || [];
  const gallerySecPass =
    galleryItems.length === 2 &&
    galleryItems.some((i) => i.url.startsWith('/uploads/')) &&
    galleryItems.some((i) => i.url.includes('images.unsplash.com')) &&
    !galleryItems.some((i) => i.url.includes('evil-phishing.org'));
  record(
    'QA-P3-SEC-02',
    'Multi-Image Gallery Array Sanitization (Untrusted Items Dropped)',
    'Security',
    gallerySecPass,
    `Original 3 items -> Filtered to ${galleryItems.length} allowlisted items (malicious item dropped)`
  );

  // SEC-03: Video Showcase Allowlist Enforcement
  const videoGood = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'video',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      videoPosterUrl: '/uploads/video-poster.webp',
    },
  }));
  const videoBad = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'video',
      videoUrl: 'https://unauthorized-cdn.net/stream.mp4',
      videoPosterUrl: 'https://unauthorized-cdn.net/poster.jpg',
    },
  }));
  const videoSecPass =
    Boolean(videoGood.media?.videoUrl) &&
    videoBad.media?.videoUrl === undefined &&
    videoBad.media?.videoPosterUrl === undefined;
  record(
    'QA-P3-SEC-03',
    'Video Showcase Player Allowlist Verification (Video & Poster URLs)',
    'Security',
    videoSecPass,
    `Google Storage retained=${Boolean(videoGood.media?.videoUrl)}, Unauthorized CDN dropped=${videoBad.media?.videoUrl === undefined}`
  );

  // SEC-04: Image + Video Combo Dual URL Allowlist Enforcement
  const comboConfig = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'image_video_combo',
      imageUrl: '/uploads/feature-photo.webp',
      comboSecondaryUrl: 'https://attacker-site.com/exploit.mp4',
    },
  }));
  const comboSecPass =
    comboConfig.media?.imageUrl === '/uploads/feature-photo.webp' &&
    comboConfig.media?.comboSecondaryUrl === undefined;
  record(
    'QA-P3-SEC-04',
    'Image + Video Combo Dual URL Allowlist Enforcement',
    'Security',
    comboSecPass,
    `Primary local URL kept, Secondary unallowlisted URL dropped`
  );

  // --- SUITE 3: MEDIA PRESENTATION ATTRIBUTES & CAPABILITIES ---
  console.log('\n>>> [SUITE 3] Media Presentation Attributes & Component Specs...');

  // MED-01: Single Image Presentation Attributes
  const singleImgFull = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'image',
      imageUrl: '/uploads/hero-preview.webp',
      imageAlt: 'Corporate Headquarters Office',
      imageCaption: 'Colombo Tech Hub Flagship Office',
      aspectRatio: '16/9',
      roundedCorners: 'xl',
      shadow: '2xl',
    },
  }));
  const med01Pass =
    singleImgFull.media?.type === 'image' &&
    singleImgFull.media.aspectRatio === '16/9' &&
    singleImgFull.media.roundedCorners === 'xl' &&
    singleImgFull.media.shadow === '2xl' &&
    singleImgFull.media.imageAlt === 'Corporate Headquarters Office';
  record(
    'QA-P3-MED-01',
    'Single Image Aspect Ratio, Radius, Shadow & Accessibility Alt Parsing',
    'Media',
    med01Pass,
    `aspectRatio=${singleImgFull.media?.aspectRatio}, rounded=${singleImgFull.media?.roundedCorners}, shadow=${singleImgFull.media?.shadow}`
  );

  // MED-02: Slider / Carousel Interval Bounds
  const sliderBoundsLow = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'slider',
      sliderAutoplay: true,
      sliderIntervalMs: 500, // Below 2000ms minimum bound
    },
  }));
  const sliderBoundsHigh = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'slider',
      sliderAutoplay: true,
      sliderIntervalMs: 25000, // Above 10000ms maximum bound
    },
  }));
  const med02Pass =
    sliderBoundsLow.media?.sliderIntervalMs === 2000 &&
    sliderBoundsHigh.media?.sliderIntervalMs === 10000;
  record(
    'QA-P3-MED-02',
    'Touch Slider / Carousel Autoplay Interval Boundary Clamping (2000-10000ms)',
    'Media',
    med02Pass,
    `Low 500ms clamped to ${sliderBoundsLow.media?.sliderIntervalMs}ms, High 25000ms clamped to ${sliderBoundsHigh.media?.sliderIntervalMs}ms`
  );

  // MED-03: Video Showcase Player Configuration
  const videoConfigFull = parseVisualConfig(JSON.stringify({
    version: 1,
    media: {
      type: 'video',
      videoUrl: '/uploads/presentation.mp4',
      videoPosterUrl: '/uploads/poster.jpg',
      videoAspectRatio: '21/9',
      videoControls: true,
      videoAutoplay: false,
      videoLoop: true,
    },
  }));
  const med03Pass =
    videoConfigFull.media?.type === 'video' &&
    videoConfigFull.media.videoAspectRatio === '21/9' &&
    videoConfigFull.media.videoControls === true;
  record(
    'QA-P3-MED-03',
    'Video Showcase Player Presentation Settings & Aspect Ratio',
    'Media',
    med03Pass,
    `type=${videoConfigFull.media?.type}, aspect=${videoConfigFull.media?.videoAspectRatio}, controls=${videoConfigFull.media?.videoControls}`
  );

  // --- SUITE 4: CMS DRAFT, PUBLISH, OCC & AUDIT LOGGING ---
  console.log('\n>>> [SUITE 4] CMS Persistence, OCC Concurrency & Revision History...');

  // Setup test section
  const targetSection = sqlite
    .prepare("SELECT * FROM page_sections WHERE section_key = 'hero' LIMIT 1")
    .get() as any;

  if (!targetSection) {
    throw new Error('Hero section not found in test database.');
  }

  const originalPublishedStyles = targetSection.published_custom_styles;
  const originalDraftStyles = targetSection.draft_custom_styles;

  // OCC-01: Update Draft with Phase 3 Layout & Media
  const phase3TestConfig: VisualCustomizationConfig = {
    version: 1,
    background: {
      type: 'color',
      colorHex: '#0B132B',
    },
    overlay: {
      enabled: true,
      type: 'solid',
      colorHex: '#004B7A',
      opacity: 25,
      blendMode: 'overlay',
    },
    layout: {
      variant: 'content_left_media_right',
      verticalAlignment: 'center',
      containerMaxWidth: 'wide',
      reverseOnMobile: true,
    },
    media: {
      type: 'image',
      imageUrl: '/uploads/1773787723447-nexilanka-logo.png',
      imageAlt: 'Nexilanka Enterprise Brand Mark',
      aspectRatio: '16/9',
      roundedCorners: 'xl',
      shadow: 'lg',
    },
  };

  const serializedPhase3 = serializeVisualConfig(phase3TestConfig);

  const updateDraftResult = updateSectionDraft(
    targetSection.id,
    {
      heading: targetSection.draft_heading || targetSection.published_heading,
      subheading: targetSection.draft_subheading || targetSection.published_subheading,
      badgeText: targetSection.draft_badge_text || targetSection.published_badge_text,
      primaryCtaLabel: targetSection.draft_primary_cta_label || targetSection.published_primary_cta_label,
      primaryCtaUrl: targetSection.draft_primary_cta_url || targetSection.published_primary_cta_url,
      secondaryCtaLabel: targetSection.draft_secondary_cta_label || targetSection.published_secondary_cta_label,
      secondaryCtaUrl: targetSection.draft_secondary_cta_url || targetSection.published_secondary_cta_url,
      contentBody: targetSection.draft_content_body || targetSection.published_content_body,
      isVisible: targetSection.draft_is_visible,
      customStyles: serializedPhase3,
    },
    targetSection.concurrency_token,
    1,
    '127.0.0.1'
  );

  const occ01Pass = updateDraftResult.success;
  record(
    'QA-P3-OCC-01',
    'OCC Draft Update with Phase 3 Responsive Layout & Media Configuration',
    'CMS & OCC',
    occ01Pass,
    `Draft updated successfully with token ${updateDraftResult.newConcurrencyToken?.substring(0, 8)}...`
  );

  // OCC-02: Stale Token Conflict Rejection
  let occ02Pass = false;
  try {
    updateSectionDraft(
      targetSection.id,
      { heading: 'Conflict Edit' },
      'stale-token-phase3-conflict',
      1,
      '127.0.0.1'
    );
  } catch (err: any) {
    if (err.message.includes('CONCURRENCY_CONFLICT')) {
      occ02Pass = true;
    }
  }

  record(
    'QA-P3-OCC-02',
    'OCC Stale Concurrency Token Rejection (Conflict Guard)',
    'CMS & OCC',
    occ02Pass,
    `Stale token rejected cleanly with conflict=true`
  );

  // CMS-01: Publish Phase 3 Layout & Media to Public Runtime
  const publishResult = publishSection(
    targetSection.id,
    updateDraftResult.newConcurrencyToken!,
    1,
    '127.0.0.1'
  );

  // Verify public readback
  const publicSections = getPageSections('/');
  const publicHero = publicSections.find((s) => s.sectionKey === 'hero');
  const parsedPublicVisual = parseVisualConfig(publicHero?.customStyles);

  const cms01Pass =
    publishResult.success &&
    parsedPublicVisual.layout?.variant === 'content_left_media_right' &&
    parsedPublicVisual.media?.type === 'image' &&
    parsedPublicVisual.media?.imageUrl === '/uploads/1773787723447-nexilanka-logo.png';
  record(
    'QA-P3-CMS-01',
    'Publish Phase 3 Layout & Media to Public Runtime & PageSections Query',
    'CMS & Publishing',
    cms01Pass,
    `Public layout=${parsedPublicVisual.layout?.variant}, media=${parsedPublicVisual.media?.type}, image=${parsedPublicVisual.media?.imageUrl}`
  );

  // AUD-01: Audit Log & Revisions Verification
  const auditEntry = sqlite
    .prepare("SELECT * FROM admin_audit_logs WHERE action_type = 'PUBLISH' AND entity_id = ? ORDER BY id DESC LIMIT 1")
    .get(String(targetSection.id)) as any;

  const aud01Pass = Boolean(auditEntry);
  record(
    'QA-P3-AUD-01',
    'Audit Log Recording with Phase 3 Publication Metadata',
    'Audit & Compliance',
    aud01Pass,
    `Audit ID #${auditEntry?.id}, Action=${auditEntry?.action_type}, Details='${auditEntry?.details}'`
  );

  // --- SUITE 5: NON-DESTRUCTIVE REVERSIBILITY & ASSET PRESERVATION ---
  console.log('\n>>> [SUITE 5] Non-Destructive Reversibility & Zero Asset Deletion Drill...');

  // Get current state of uploads directory before reversal
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  const filesBefore = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];

  // Reversal: Reset Hero section to clean untouched baseline (null customStyles)
  const resetSectionResult = updateSectionDraft(
    targetSection.id,
    {
      heading: targetSection.published_heading,
      subheading: targetSection.published_subheading,
      badgeText: targetSection.published_badge_text,
      primaryCtaLabel: targetSection.published_primary_cta_label,
      primaryCtaUrl: targetSection.published_primary_cta_url,
      secondaryCtaLabel: targetSection.published_secondary_cta_label,
      secondaryCtaUrl: targetSection.published_secondary_cta_url,
      contentBody: targetSection.published_content_body,
      isVisible: 1,
      customStyles: null,
    },
    publishResult.newConcurrencyToken!,
    1,
    '127.0.0.1'
  );

  const publishResetResult = publishSection(
    targetSection.id,
    resetSectionResult.newConcurrencyToken!,
    1,
    '127.0.0.1'
  );

  // Verify uploads directory after reversal
  const filesAfter = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];
  const zeroFilesDeleted =
    filesBefore.length === filesAfter.length &&
    filesBefore.every((f) => filesAfter.includes(f));

  // Verify public readback after reset
  const resetPublicSections = getPageSections('/');
  const resetPublicHero = resetPublicSections.find((s) => s.sectionKey === 'hero');
  const resetParsedVisual = parseVisualConfig(resetPublicHero?.customStyles);

  const rev01Pass =
    publishResetResult.success &&
    zeroFilesDeleted &&
    resetParsedVisual.layout?.variant === 'existing' &&
    resetParsedVisual.media?.type === 'none';
  record(
    'QA-P3-REV-01',
    'Non-Destructive Reversibility Drill (Reset to Untouched Baseline with 0 File Deletions)',
    'Reversibility',
    rev01Pass,
    `Files before: ${filesBefore.length}, Files after: ${filesAfter.length} (0 deleted). Layout reset to existing, media to none.`
  );

  // REV-02: Revision History Snapshot Preservation
  const phase3SnapshotRevision = sqlite
    .prepare("SELECT * FROM content_revisions WHERE entity_type = 'page_section' AND entity_id = ? AND data_snapshot LIKE '%content_left_media_right%' ORDER BY id DESC LIMIT 1")
    .get(targetSection.id) as any;

  const rev02Pass = Boolean(phase3SnapshotRevision);
  record(
    'QA-P3-REV-02',
    'Historical Revision Snapshot Persistence (Phase 3 Customization Preserved in Version Tree)',
    'Reversibility',
    rev02Pass,
    `Found historical revision #${phase3SnapshotRevision?.version_number} preserving Phase 3 customStyles`
  );

  // --- SUMMARY ---
  console.log('\n================================================================');
  console.log('PHASE 3 INDEPENDENT QA EXECUTION SUMMARY');
  console.log('================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log(`TOTAL CHECKS : ${total}`);
  console.log(`PASSED       : ${passed}`);
  console.log(`FAILED       : ${failed}`);
  console.log(`STATUS       : ${failed === 0 ? '🟢 ALL CHECKS PASSED' : '🔴 TESTS FAILED'}`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase3TestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
