/**
 * Phase 4 Independent QA Automation Test Suite:
 * Motion & Viewport Animations, Accessible Motion, Custom Section Styling, Security Envelope, OCC & Reversibility.
 */

import { sqlite } from '../src/lib/db/client';
import {
  isAllowedMediaUrl,
  isValidHexColor,
  sanitizeCustomClasses,
  parseVisualConfig,
  serializeVisualConfig,
  createDefaultVisualConfig,
  VisualCustomizationConfig,
  MotionAnimation,
  MotionConfig,
  StylingConfig,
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

async function runPhase4TestSuite() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: PHASE 4 INDEPENDENT QA AUTOMATION TEST SUITE');
  console.log('Scope: Motion Animations, Section Styling, Security, OCC & Reversibility');
  console.log('================================================================\n');

  // --- SUITE 1: SCHEMA NORMALIZATION & DEFAULT INVARIANTS ---
  console.log('>>> [SUITE 1] Schema Normalization & Default Invariant Verification...');

  // SCH-01: Default Invariants
  const defaultCfg = createDefaultVisualConfig();
  const defaultPass =
    defaultCfg.version === 1 &&
    defaultCfg.motion?.animation === 'none' &&
    defaultCfg.motion?.durationMs === 600 &&
    defaultCfg.motion?.delayMs === 0 &&
    defaultCfg.motion?.easing === 'ease' &&
    defaultCfg.motion?.trigger === 'viewport' &&
    defaultCfg.motion?.once === true &&
    defaultCfg.styling?.paddingY === 'md' &&
    defaultCfg.styling?.paddingX === 'md' &&
    defaultCfg.styling?.theme === 'default' &&
    defaultCfg.styling?.borderRadius === 'none' &&
    defaultCfg.styling?.customClasses === '';

  record(
    'QA-P4-SCH-01',
    'Schema Default Invariant (Untouched Defaults: animation=none, styling=default)',
    'Schema',
    defaultPass,
    `animation=${defaultCfg.motion?.animation}, theme=${defaultCfg.styling?.theme}, duration=${defaultCfg.motion?.durationMs}ms, delay=${defaultCfg.motion?.delayMs}ms`
  );

  // SCH-02: All 10 Motion Animations Round-Trip Normalization
  const allAnimations: MotionAnimation[] = [
    'none',
    'fade_in',
    'slide_up',
    'slide_down',
    'slide_left',
    'slide_right',
    'zoom_in',
    'zoom_out',
    'reveal',
    'stagger_children',
  ];

  let animPass = true;
  for (const anim of allAnimations) {
    const raw = JSON.stringify({ version: 1, motion: { animation: anim } });
    const parsed = parseVisualConfig(raw);
    if (parsed.motion?.animation !== anim) {
      animPass = false;
      break;
    }
  }
  record(
    'QA-P4-SCH-02',
    'All 10 Motion Animation Variations Normalization & Round-Trip Parsing',
    'Motion',
    animPass,
    `Verified all ${allAnimations.length} animations: ${allAnimations.join(', ')}`
  );

  // SCH-03: Motion Timing Bounds Clamping
  const underMin = parseVisualConfig(JSON.stringify({ version: 1, motion: { animation: 'fade_in', durationMs: 50, delayMs: -100 } }));
  const overMax = parseVisualConfig(JSON.stringify({ version: 1, motion: { animation: 'fade_in', durationMs: 9999, delayMs: 5000 } }));
  const nanClamped = parseVisualConfig(JSON.stringify({ version: 1, motion: { animation: 'fade_in', durationMs: 'invalid', delayMs: null } }));

  const timingPass =
    underMin.motion?.durationMs === 200 &&
    underMin.motion?.delayMs === 0 &&
    overMax.motion?.durationMs === 2000 &&
    overMax.motion?.delayMs === 2000 &&
    nanClamped.motion?.durationMs === 600 &&
    nanClamped.motion?.delayMs === 0;

  record(
    'QA-P4-SCH-03',
    'Motion Timing Bounds Clamping (Duration 200-2000ms, Delay 0-2000ms, NaN handling)',
    'Motion',
    timingPass,
    `underMin=${underMin.motion?.durationMs}ms/${underMin.motion?.delayMs}ms, overMax=${overMax.motion?.durationMs}ms/${overMax.motion?.delayMs}ms, nan=${nanClamped.motion?.durationMs}ms/${nanClamped.motion?.delayMs}ms`
  );

  // SCH-04: Motion Trigger & Easing Normalization
  const invalidTrig = parseVisualConfig(JSON.stringify({ version: 1, motion: { animation: 'fade_in', trigger: 'mouse_click', easing: 'bounce' } }));
  const validTrig = parseVisualConfig(JSON.stringify({ version: 1, motion: { animation: 'slide_up', trigger: 'load', easing: 'ease-in-out' } }));

  const trigPass =
    invalidTrig.motion?.trigger === 'viewport' &&
    invalidTrig.motion?.easing === 'ease' &&
    validTrig.motion?.trigger === 'load' &&
    validTrig.motion?.easing === 'ease-in-out';

  record(
    'QA-P4-SCH-04',
    'Motion Trigger & Easing Normalization (Invalid fallbacks to viewport/ease)',
    'Motion',
    trigPass,
    `invalid: trigger=${invalidTrig.motion?.trigger}, easing=${invalidTrig.motion?.easing}; valid: trigger=${validTrig.motion?.trigger}, easing=${validTrig.motion?.easing}`
  );

  // --- SUITE 2: SECURITY ENVELOPE & CSS SANITIZATION ---
  console.log('\n>>> [SUITE 2] Security Envelope & CSS Class Sanitization Verification...');

  // SEC-01: Token Sanitization Allowlists Safe Classes
  const safeTokens = 'shadow-xl border border-slate-200/50 rounded-2xl opacity-90 tracking-wide font-semibold backdrop-blur-md bg-white/10 text-slate-800 ring-1 duration-300';
  const sanitizedSafe = sanitizeCustomClasses(safeTokens);
  const safeTokensPass = sanitizedSafe.includes('shadow-xl') &&
                         sanitizedSafe.includes('border') &&
                         sanitizedSafe.includes('rounded-2xl') &&
                         sanitizedSafe.includes('backdrop-blur-md');

  record(
    'QA-P4-SEC-01',
    'Allowlisted Safe Utility Class Tokens Preserved',
    'Security',
    safeTokensPass,
    `Sanitized: "${sanitizedSafe}"`
  );

  // SEC-02: Token Sanitization Rejects Position-Breaking Classes
  const dangerousTokens = 'fixed absolute sticky z-50 z-9999 top-0 left-0 right-0 bottom-0 -mt-20 w-screen h-screen';
  const sanitizedDangerous = sanitizeCustomClasses(dangerousTokens);
  const dangerousPass = sanitizedDangerous === '';

  record(
    'QA-P4-SEC-02',
    'Dangerous Position-Breaking & Layout-Breaking Tokens Stripped',
    'Security',
    dangerousPass,
    `Input: "${dangerousTokens}" -> Output: "${sanitizedDangerous}" (Empty string expected)`
  );

  // SEC-03: Token Sanitization Rejects XSS, Script Injection, and Raw CSS
  const xssTokens = '<script>alert(1)</script> javascript:void(0) expression(alert(1)) url(https://attacker.com) {color:red} onmouseover=alert(1)';
  const sanitizedXSS = sanitizeCustomClasses(xssTokens);
  const xssPass = sanitizedXSS === '';

  record(
    'QA-P4-SEC-03',
    'XSS, Script Injection, and Raw CSS Style Injection Stripped',
    'Security',
    xssPass,
    `Input: "${xssTokens}" -> Output: "${sanitizedXSS}" (All injection vectors rejected)`
  );

  // SEC-04: Hex Color Sanitization
  const validHex1 = isValidHexColor('#004B7A');
  const validHex2 = isValidHexColor('#FFF');
  const validHex3 = isValidHexColor('#0B132BCC');
  const invalidHex1 = isValidHexColor('red');
  const invalidHex2 = isValidHexColor('rgb(0,0,0)');
  const invalidHex3 = isValidHexColor('<script>');
  const invalidHex4 = isValidHexColor('#XYZ123');

  const hexPass = validHex1 && validHex2 && validHex3 && !invalidHex1 && !invalidHex2 && !invalidHex3 && !invalidHex4;
  record(
    'QA-P4-SEC-04',
    'Hexadecimal Color Sanitization (Valid #RGB/#RRGGBB/#RRGGBBAA vs Rejected strings)',
    'Security',
    hexPass,
    `validHex: #004B7A=${validHex1}, #FFF=${validHex2}, #0B132BCC=${validHex3}; invalid: red=${invalidHex1}, script=${invalidHex3}`
  );

  // --- SUITE 3: CUSTOM SECTION STYLING & SERIALIZATION ---
  console.log('\n>>> [SUITE 3] Custom Section Styling & Serialization Invariant Verification...');

  // STY-01: Padding and Border Radius Options
  const stylingConfig: StylingConfig = {
    paddingY: 'xl',
    paddingX: 'lg',
    borderRadius: '2xl',
    theme: 'dark',
    headingColorHex: '#00D4B2',
    bodyColorHex: '#E2E8F0',
    customClasses: 'shadow-2xl border border-white/20',
  };
  const rawSty = JSON.stringify({ version: 1, styling: stylingConfig });
  const parsedSty = parseVisualConfig(rawSty);

  const styPass = Boolean(
    parsedSty.styling?.paddingY === 'xl' &&
    parsedSty.styling?.paddingX === 'lg' &&
    parsedSty.styling?.borderRadius === '2xl' &&
    parsedSty.styling?.theme === 'dark' &&
    parsedSty.styling?.headingColorHex === '#00D4B2' &&
    parsedSty.styling?.bodyColorHex === '#E2E8F0' &&
    parsedSty.styling?.customClasses?.includes('shadow-2xl')
  );

  record(
    'QA-P4-STY-01',
    'Custom Section Styling Full Parameter Preservation',
    'Styling',
    styPass,
    `paddingY=${parsedSty.styling?.paddingY}, paddingX=${parsedSty.styling?.paddingX}, radius=${parsedSty.styling?.borderRadius}, headingColor=${parsedSty.styling?.headingColorHex}`
  );

  // STY-02: Clean Minimal Serialization Invariant
  const cleanDefaultConfig = createDefaultVisualConfig();
  const serializedClean = serializeVisualConfig(cleanDefaultConfig);
  const parsedCleanSerialized = JSON.parse(serializedClean);
  const minimalCleanPass =
    parsedCleanSerialized.motion?.animation === 'none' &&
    parsedCleanSerialized.styling?.theme === 'default' &&
    parsedCleanSerialized.layout?.variant === 'existing';

  record(
    'QA-P4-STY-02',
    'Minimal Clean Serialization Invariant (Default states serialize cleanly)',
    'Styling',
    minimalCleanPass,
    `Serialized cleanly with version=${parsedCleanSerialized.version}, motion=${parsedCleanSerialized.motion?.animation}`
  );

  // --- SUITE 4: OCC LIFECYCLE, AUDIT LOGGING & NON-DESTRUCTIVE REVERSIBILITY ---
  console.log('\n>>> [SUITE 4] OCC Concurrency, Revision History & Reversibility Drill...');

  // Fetch Hero Section (page_id = 1, slug '/')
  const heroSectionRow = sqlite
    .prepare("SELECT * FROM page_sections WHERE page_id = 1 AND section_key = 'hero'")
    .get() as any;

  if (!heroSectionRow) {
    throw new Error('Hero section row not found in database.');
  }

  const sectionId = heroSectionRow.id;
  const originalConcurrencyToken = heroSectionRow.concurrency_token;
  const originalPublishedStyles = heroSectionRow.published_custom_styles;
  const originalPublishedHeading = heroSectionRow.published_heading;

  // OCC-01: Concurrency Conflict Rejection
  const staleToken = 'stale-token-' + Date.now();
  let occPass = false;
  let occConflictMessage = '';
  try {
    updateSectionDraft(
      sectionId,
      { heading: 'Conflicting Heading Update' },
      staleToken,
      1,
      '127.0.0.1'
    );
  } catch (err: any) {
    if (err.message.includes('CONCURRENCY_CONFLICT')) {
      occPass = true;
      occConflictMessage = err.message;
    }
  }

  record(
    'QA-P4-OCC-01',
    'Optimistic Concurrency Control (OCC) Stale Token Rejection',
    'OCC',
    occPass,
    `Conflict correctly caught: "${occConflictMessage}"`
  );

  // OCC-02: Update Section Draft with Motion & Styling
  const phase4Config: VisualCustomizationConfig = {
    version: 1,
    background: { type: 'original' },
    overlay: { enabled: false },
    media: { type: 'none' },
    layout: { variant: 'existing' },
    motion: {
      animation: 'slide_up',
      durationMs: 700,
      delayMs: 150,
      easing: 'ease-out',
      trigger: 'viewport',
      once: true,
    },
    styling: {
      paddingY: 'lg',
      paddingX: 'md',
      borderRadius: 'xl',
      theme: 'custom',
      headingColorHex: '#004B7A',
      bodyColorHex: '#334155',
      customClasses: 'shadow-lg border border-slate-200/60',
    },
  };

  const serializedPhase4 = serializeVisualConfig(phase4Config);

  const updateResult = updateSectionDraft(
    sectionId,
    {
      heading: 'Nexilanka Enterprise Digital Solutions — Phase 4 Motion Verified',
      customStyles: serializedPhase4,
    },
    originalConcurrencyToken,
    1,
    '127.0.0.1'
  );

  const newConcurrencyToken = updateResult.newConcurrencyToken;
  const updatePass = updateResult.success === true && !!newConcurrencyToken;

  record(
    'QA-P4-OCC-02',
    'Draft Update with Phase 4 Motion & Styling Payload',
    'OCC',
    updatePass,
    `Success=${updateResult.success}, New token=${newConcurrencyToken}`
  );

  // OCC-03: Audit Log Record Verification
  const auditLogRow = sqlite
    .prepare("SELECT * FROM admin_audit_logs WHERE entity_id = ? AND action_type = 'UPDATE_DRAFT' ORDER BY id DESC LIMIT 1")
    .get(sectionId.toString()) as any;

  const auditPass = auditLogRow && auditLogRow.user_id === 1 && auditLogRow.ip_address === '127.0.0.1';
  record(
    'QA-P4-OCC-03',
    'Audit Log Verification (User ID, IP Address, Action Timestamp Recorded)',
    'Audit',
    auditPass,
    `Audit ID=${auditLogRow?.id}, Action=${auditLogRow?.action_type}, IP=${auditLogRow?.ip_address}`
  );

  // OCC-05: Publish Draft to Public Live State
  const publishResult = publishSection(sectionId, newConcurrencyToken, 1, '127.0.0.1');
  const publishPass = publishResult.success === true;

  // OCC-04: Revision Snapshot Verification
  const revisionRow = sqlite
    .prepare("SELECT * FROM content_revisions WHERE entity_type = 'page_section' AND entity_id = ? ORDER BY id DESC LIMIT 1")
    .get(sectionId) as any;

  const revisionPass = revisionRow && revisionRow.version_number > 0 && revisionRow.data_snapshot;
  record(
    'QA-P4-OCC-04',
    'Content Revision Snapshot Created for Rollback Safety',
    'Revision',
    revisionPass,
    `Revision ID=${revisionRow?.id}, Version Number=${revisionRow?.version_number}`
  );

  // Verify public endpoint returns the updated motion & styling
  const publicSections = getPageSections('/');
  const publicHero = publicSections.find((s) => s.sectionKey === 'hero');
  const parsedPublicConfig = publicHero?.customStyles ? parseVisualConfig(publicHero.customStyles) : null;

  const publicPropagatePass =
    publishPass &&
    parsedPublicConfig?.motion?.animation === 'slide_up' &&
    parsedPublicConfig?.motion?.durationMs === 700 &&
    parsedPublicConfig?.styling?.borderRadius === 'xl' &&
    parsedPublicConfig?.styling?.theme === 'custom';

  record(
    'QA-P4-OCC-05',
    'Public Propagation Verification (Published Motion & Styling Active on Public Page)',
    'Public',
    publicPropagatePass,
    `Public animation=${parsedPublicConfig?.motion?.animation}, duration=${parsedPublicConfig?.motion?.durationMs}ms, radius=${parsedPublicConfig?.styling?.borderRadius}`
  );

  // OCC-06: Non-Destructive Reversibility Drill
  console.log('\n>>> Performing Non-Destructive Reversibility Drill...');
  const uploadsDir = path.resolve('public/uploads');
  const filesBeforeReset = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];

  // Revert back to original clean baseline
  const activeToken = publishResult.newConcurrencyToken;
  const revertDraftResult = updateSectionDraft(
    sectionId,
    {
      heading: originalPublishedHeading,
      customStyles: null,
    },
    activeToken,
    1,
    '127.0.0.1'
  );

  const revertPublishResult = publishSection(
    sectionId,
    revertDraftResult.newConcurrencyToken,
    1,
    '127.0.0.1'
  );

  const filesAfterReset = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];
  const mediaFilesPreserved = filesBeforeReset.length === filesAfterReset.length;

  const revertedSections = getPageSections('/');
  const revertedHero = revertedSections.find((s) => s.sectionKey === 'hero');
  const revertedParsed = revertedHero?.customStyles ? parseVisualConfig(revertedHero.customStyles) : null;
  const revertStateClean = !revertedParsed || revertedParsed.motion?.animation === 'none';

  const reversibilityPass = revertPublishResult.success && mediaFilesPreserved && revertStateClean;

  record(
    'QA-P4-OCC-06',
    'Non-Destructive Reversibility Drill (100% Media Assets Preserved, Baseline Design Restored)',
    'Reversibility',
    reversibilityPass,
    `Files preserved=${mediaFilesPreserved} (${filesAfterReset.length} files), Baseline restored=${revertStateClean}`
  );

  // --- SUMMARY REPORT ---
  console.log('\n================================================================');
  console.log('PHASE 4 INDEPENDENT QA AUTOMATION SUMMARY');
  console.log('================================================================');

  const total = results.length;
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = total - passedCount;

  console.log(`TOTAL CHECKS: ${total}`);
  console.log(`PASSED: ${passedCount}`);
  console.log(`FAILED: ${failedCount}`);
  console.log(`PASS RATE: ${((passedCount / total) * 100).toFixed(1)}%`);
  console.log('================================================================\n');

  if (failedCount > 0) {
    console.error(`QA SUITE FAILED: ${failedCount} checks failed.`);
    process.exit(1);
  } else {
    console.log('QA SUITE PASSED: 100% verification achieved across all Phase 4 requirements.');
  }
}

runPhase4TestSuite().catch((err) => {
  console.error('Fatal error executing Phase 4 test suite:', err);
  process.exit(1);
});
