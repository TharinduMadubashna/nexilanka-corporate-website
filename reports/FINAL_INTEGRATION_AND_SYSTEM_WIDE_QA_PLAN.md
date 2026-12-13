# NEXILANKA INTERNATIONAL (PVT) LTD
## Enterprise Technology & Quality Assurance Division
### Final Integration & System-Wide QA Plan: Universal Visual Customization System

---

**Document Control:**
- **Product:** Nexilanka Corporate Platform (`nexilanka-corporate-website-dev`)
- **System Scope:** Universal Visual Customization System — Final Platform Integration & System-Wide Verification
- **Executive Coordinator:** `CEO` (Chief Executive AI Officer & Enterprise Coordinator)
- **Lead QA Engineer:** `QAEngineer` (Executive Verification Lead)
- **Reviewing Authority:** Managing Director (`MD`)
- **Document Date:** 2026-11-19T11:00:00+05:30
- **Implementation Status:** **FROZEN (PLANNING & COMPATIBILITY ASSESSMENT ONLY — PENDING EXPLICIT MD AUTHORIZATION)**
- **Target Sandbox:** `http://localhost:3001`
- **Protected Environment:** Production (`port 3000`, production SQLite DB, DNS, hosting untouched)

---

## 1. Executive Summary & Objective

Following the formal acceptance of **Phase 1 (Master Architecture)**, **Phase 2 (Backgrounds & Overlays — 28/28 PASS)**, **Phase 3 (Media Components & Responsive Layouts — 16/16 PASS)**, and **Phase 4 (Motion Animations & Custom Styling — 16/16 PASS)**, the Universal Visual Customization System has successfully completed all individual subsystem engineering phases.

In accordance with the **MANAGING DIRECTOR — FINAL INTEGRATION & SYSTEM-WIDE QA PLANNING** authorization, this document establishes the comprehensive integration architecture, system-wide test matrix, risk mitigation framework, and required empirical evidence for final platform acceptance.

### Core Objectives:
1. **Holistic Subsystem Integration:** Harmonize Backgrounds, Overlays, Media Presentation Components, Responsive Layout Variations, Motion Animations, and Custom Section Styling into a single, cohesive engine.
2. **Universal Section Coverage:** Extend visual customization across all 22 compatible sections spanning all 8 platform routes (`/`, `/about`, `/services`, `/portfolio`, `/careers`, `/products`, `/insights`, `/contact`).
3. **Preservation of Untouched Invariant:** Enforce zero DOM wrapper overhead (`<>{children}</>`) and zero visual alteration when sections remain unconfigured.
4. **Portfolio Showcase Integration:** Verify that portfolio cards, concept demo transparency badges, category filters, and project mockups integrate seamlessly with visual wrapper layouts.
5. **Rigorous System-Wide QA:** Execute a 32-check empirical test suite validating functionality, security, OCC, accessibility, reversibility, and multi-viewport responsiveness.
6. **Strict Implementation Freeze:** All code changes and execution remain frozen until the Managing Director issues formal written approval.

---

## 2. Platform Architecture & Section Coverage Audit

### 2.1 The 22 Compatible Platform Sections Across 8 Routes

The Nexilanka CMS database manages 22 sections across 8 public routes:

```mermaid
graph TD
    CMS[Nexilanka Corporate Platform] --> R1["/ (Home - 7 Sections)"]
    CMS --> R2["/about (About Us - 3 Sections)"]
    CMS --> R3["/services (Services - 2 Sections)"]
    CMS --> R4["/portfolio (Portfolio - 2 Sections)"]
    CMS --> R5["/careers (Careers - 2 Sections)"]
    CMS --> R6["/products (Products - 2 Sections)"]
    CMS --> R7["/insights (Insights - 2 Sections)"]
    CMS --> R8["/contact (Contact - 2 Sections)"]

    R1 --> S1[hero]
    R1 --> S2[services_overview]
    R1 --> S3[featured_products]
    R1 --> S4[portfolio_preview]
    R1 --> S5[why_choose_us]
    R1 --> S6[stats_counter]
    R1 --> S7[cta_banner]

    R2 --> S8[about_intro]
    R2 --> S9[core_values]
    R2 --> S10[leadership]

    R3 --> S11[services_hero]
    R3 --> S12[services_process]

    R4 --> S13[portfolio_hero]
    R4 --> S14[portfolio_case_studies]

    R5 --> S15[careers_hero]
    R5 --> S16[careers_culture]

    R6 --> S17[products_hero]
    R6 --> S18[products_flagship]

    R7 --> S19[insights_hero]
    R7 --> S20[insights_featured]

    R8 --> S21[contact_intro]
    R8 --> S22[contact_faq]
```

### 2.2 Unified Schema Definition (`VisualCustomizationConfig`)
All customizations are stored in the single JSON column `custom_styles` in `page_sections`, requiring zero database schema migrations:

```typescript
export interface VisualCustomizationConfig {
  version: 1;
  background?: {
    type: 'original' | 'image' | 'video' | 'color' | 'gradient';
    imageUrl?: string;
    imagePosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
    imageSize?: 'cover' | 'contain' | 'auto';
    imageRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
    imageAttachment?: 'scroll' | 'fixed';
    videoUrl?: string;
    videoPosterUrl?: string;
    videoLoop?: boolean;
    videoMuted?: boolean;
    videoAutoplay?: boolean;
    videoPlaysInline?: boolean;
    colorHex?: string;
    gradientDirection?: 'to-r' | 'to-br' | 'to-b' | 'to-bl' | 'radial';
    gradientFrom?: string;
    gradientVia?: string;
    gradientTo?: string;
    gradientPreset?: 'corporate-blue' | 'ocean-teal' | 'sunset-glow' | 'executive-dark' | 'emerald-clean' | 'custom';
  };
  overlay?: {
    enabled: boolean;
    type?: 'solid' | 'gradient';
    colorHex?: string;
    gradientFrom?: string;
    gradientTo?: string;
    opacity?: number; // 0 to 100
    blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten';
  };
  media?: {
    type: 'none' | 'image' | 'gallery' | 'slider' | 'video' | 'image_video_combo';
    imageUrl?: string;
    imageAlt?: string;
    imageCaption?: string;
    aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '21/9';
    roundedCorners?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    galleryItems?: MediaItem[];
    sliderAutoplay?: boolean;
    sliderIntervalMs?: number; // 2000 to 10000
    sliderShowDots?: boolean;
    sliderShowArrows?: boolean;
    videoUrl?: string;
    videoPosterUrl?: string;
    videoAspectRatio?: '16/9' | '4/3' | '21/9';
    videoControls?: boolean;
    comboSecondaryUrl?: string;
  };
  layout?: {
    variant:
      | 'existing'
      | 'content_left_media_right'
      | 'content_right_media_left'
      | 'content_above_media_below'
      | 'media_above_content_below'
      | 'media_background_content_overlay'
      | 'split_50_50'
      | 'split_60_40'
      | 'split_40_60'
      | 'card_grid'
      | 'full_width_banner'
      | 'compact_row';
    verticalAlignment?: 'top' | 'center' | 'bottom';
    containerMaxWidth?: 'default' | 'narrow' | 'standard' | 'wide' | 'full';
    reverseOnMobile?: boolean;
  };
  motion?: {
    animation:
      | 'none'
      | 'fade_in'
      | 'slide_up'
      | 'slide_down'
      | 'slide_left'
      | 'slide_right'
      | 'zoom_in'
      | 'zoom_out'
      | 'reveal'
      | 'stagger_children';
    durationMs?: number; // 200 to 2000
    delayMs?: number;    // 0 to 2000
    easing?: 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
    trigger?: 'viewport' | 'load';
    once?: boolean;
  };
  styling?: {
    paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    paddingX?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    theme?: 'default' | 'light' | 'dark' | 'custom';
    headingColorHex?: string;
    bodyColorHex?: string;
    borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    customClasses?: string;
  };
}
```

---

## 3. The 10 Mandated Verification Domains

| Domain | Focus Area | Verification Standard |
|---|---|---|
| **1. Backgrounds & Overlays** | Color, gradients, images, videos, overlays | Full rendering with loop/muted autoplay, poster fallback, and blend modes. |
| **2. Media Presentation** | 5 media presentation components | Single image, gallery with modal lightbox, touch slider, video player, dual combo. |
| **3. Responsive Layouts** | 11 layout variations | Correct CSS grid/flex structures; `existing` untouched default preserved. |
| **4. Motion & Viewport** | 10 animations & reduced-motion | Passive IntersectionObserver triggers; `@media (prefers-reduced-motion: reduce)` zero-motion enforcement. |
| **5. Custom Styling** | Padding, borders, themes, classes | Scoped paddings, validated hex typography colors, safe utility class allowlisting. |
| **6. Universal Coverage** | All 22 sections across 8 routes | Complete capability across all routes while maintaining 0 overhead when unconfigured. |
| **7. Portfolio Showcase** | Project cards & presentations | Interactive demonstrations, category filters, mockup presets, concept demo transparency badges. |
| **8. Admin CMS Lifecycle** | Draft, preview, publish, reset, OCC | OCC concurrency token checking, live preview route (`/api/admin/preview`), atomic promotion, audit logging. |
| **9. Media Library** | Storage & asset safety | File upload limits, mime type validation, approved external host allowlist, non-destructive reversibility. |
| **10. Baseline Regression** | Multi-viewport visual fidelity | Zero visual shifts on unconfigured pages compared against pre-customization baseline screenshots. |

---

## 4. Master System-Wide Test Matrix (32 Checks)

The final automated test suite (`scripts/test-system-wide-integration-qa.ts`) will execute 32 empirical checks:

```mermaid
flowchart TD
    Start["Master System-Wide QA Suite (32 Checks)"]
    Start --> S1["Suite 1: Schema & Normalization (4 Checks)"]
    Start --> S2["Suite 2: Security & CSS Sanitization (4 Checks)"]
    Start --> S3["Suite 3: Media & Layout Architecture (5 Checks)"]
    Start --> S4["Suite 4: Motion & Accessibility Governance (4 Checks)"]
    Start --> S5["Suite 5: Universal Section Coverage (4 Checks)"]
    Start --> S6["Suite 6: Portfolio Showcase Integration (3 Checks)"]
    Start --> S7["Suite 7: CMS Lifecycle, OCC & Rollback (4 Checks)"]
    Start --> S8["Suite 8: Reversibility & Visual Regression (4 Checks)"]
```

### Complete Test Specifications:

| Test ID | Category | Target / Requirement | Verification Criteria |
|---|---|---|---|
| **QA-INT-01** | Schema | Default Invariant Zero Overhead | Unconfigured config yields `<>{children}</>` and `null` background. |
| **QA-INT-02** | Schema | Schema Serialization Round-Trip | Full configuration serializes and deserializes without loss. |
| **QA-INT-03** | Schema | Legacy URL String Normalization | Unwrapped image URLs cleanly parse into standard background objects. |
| **QA-INT-04** | Schema | Minimal Database Serialization | Default configurations serialize without bloat to preserve database economy. |
| **QA-INT-05** | Security | External Media Host Allowlist | Approved hosts accepted; unauthorized external domains rejected. |
| **QA-INT-06** | Security | Disallowed Protocols Block | `javascript:`, `data:`, `file:`, `vbscript:` unconditionally rejected. |
| **QA-INT-07** | Security | Safe Utility Token Allowlist | Allowlisted prefixes (`border-`, `shadow-`, `opacity-`, etc.) retained. |
| **QA-INT-08** | Security | CSS Injection & XSS Guard | Position-breaking classes (`fixed`, `absolute`, `z-`) and script tags stripped. |
| **QA-INT-09** | Media | Single Image Component | Image renders with configured aspect ratio, rounded corners, and shadow. |
| **QA-INT-10** | Media | Multi-Image Gallery Lightbox | Gallery items render with valid URLs and responsive thumbnail grids. |
| **QA-INT-11** | Media | Touch Slider Interval Clamping | Slider intervals clamped to safe bounds [2000, 10000]ms. |
| **QA-INT-12** | Media | Video Showcase Controls | Video controls, autoplay mute policy, and poster fallback active. |
| **QA-INT-13** | Media | Dual Image + Video Combo | Both primary and secondary media assets validate against host allowlist. |
| **QA-INT-14** | Layout | 11 Responsive Layout Variants | All 11 layout variants normalize and render correct structural classes. |
| **QA-INT-15** | Layout | Mobile Reverse Column Order | `reverseOnMobile: true` generates responsive flex/grid order inversion. |
| **QA-INT-16** | Layout | Container Max Width Classes | Width tokens (`narrow`, `standard`, `wide`, `full`) apply correctly. |
| **QA-INT-17** | Motion | 10 Motion Animation Variants | All 10 animation keyframes (`fade_in`, `slide_up`, etc.) render accurately. |
| **QA-INT-18** | Motion | Timing Bounds Clamping | Duration [200, 2000]ms and delay [0, 2000]ms clamped safely. |
| **QA-INT-19** | Motion | Passive IntersectionObserver | Viewport trigger initializes observer with `threshold: 0.15` and disconnects. |
| **QA-INT-20** | Motion | Reduced-Motion Override | `@media (prefers-reduced-motion: reduce)` enforces zero motion and 100% opacity. |
| **QA-INT-21** | Styling | Section Scoped Padding | Vertical and horizontal padding classes apply without layout leakage. |
| **QA-INT-22** | Styling | Border Radius & Theme Styles | Radius tokens (`sm` to `2xl`) and theme classes apply cleanly. |
| **QA-INT-23** | Styling | Hex Typography Colors | Hex heading/body colors validated and scoped via CSS custom properties. |
| **QA-INT-24** | Sections | 22-Section Universal Coverage | All 22 sections in database accept visual customization without schema errors. |
| **QA-INT-25** | Portfolio | Portfolio Card Compatibility | Visual wrapper surrounds portfolio sections without displacing cards. |
| **QA-INT-26** | Portfolio | Concept Demo Transparency | Transparency notice and "CONCEPT DEMO" badges remain visible and intact. |
| **QA-INT-27** | CMS | OCC Concurrency Conflict Guard | Stale concurrency token throws `CONCURRENCY_CONFLICT` error. |
| **QA-INT-28** | CMS | Live Draft Preview Route | `/api/admin/preview?slug=...` returns draft content without public publish. |
| **QA-INT-29** | CMS | Audit Log Generation | `UPDATE_DRAFT` and `PUBLISH` log user ID, IP address, and timestamp. |
| **QA-INT-30** | CMS | Immutable Revision Snapshot | `content_revisions` records complete pre-publication snapshot. |
| **QA-INT-31** | Reversibility | Non-Destructive Reversibility | Resetting section restores clean baseline; 100% media files preserved. |
| **QA-INT-32** | Baseline | Full Visual Regression Check | Multi-viewport screenshot diff against pre-customization baseline confirms 0 drift. |

---

## 5. Risk Assessment & Mitigation Framework

| Risk Description | Severity | Likelihood | Architectural Mitigation Control |
|---|:---:|:---:|---|
| **1. Arbitrary CSS / Script Injection** | High | Low | Two-tier security envelope: token-level allowlisting (`sanitizeCustomClasses`) + strict regex hex validation (`isValidHexColor`). Zero raw `<style>` tags or arbitrary URL injection permitted. |
| **2. Layout Reflow / Animation Jank** | Medium | Low | Animations constrained exclusively to GPU-accelerated properties (`opacity`, `transform: translate3d/scale3d`). Zero layout-triggering properties animated during runtime. |
| **3. Vestibular Disorientation (Motion Sensitivity)** | High | Medium | Hardcoded `@media (prefers-reduced-motion: reduce)` CSS block overriding all animations with `animation: none !important; opacity: 1 !important;`. |
| **4. Concurrent Administrator Overwrites** | Medium | Medium | Strict Optimistic Concurrency Control (OCC) requiring matching `concurrency_token`. Atomic SQLite immediate transactions reject stale updates. |
| **5. Media Asset Deletion on Section Reset** | High | Low | Section resets modify only the `custom_styles` column in SQLite. Disk storage (`public/uploads`) is decoupled and completely untouched during reset/rollback drills. |
| **6. Production Environment Leakage** | Critical | Negligible | Complete isolation: all commands and dev servers bound to port 3001 and local development database. Port 3000, production DB, live DNS, and hosting remain strictly offline and frozen. |

---

## 6. Implementation Scope & Plan of Execution (Once Authorized)

When explicit authorization is granted by the Managing Director, execution will proceed in 4 ordered stages:

```mermaid
sequenceDiagram
    autonumber
    participant MD as Managing Director
    participant CEO as Executive AI Officer
    participant Dev as Engineering Team
    participant QA as Lead QA Engineer

    MD->>CEO: Explicit Authorization to Implement
    CEO->>Dev: Execute Stage 1: Client Views Universal Wrapper Integration
    Dev-->>CEO: All 22 Sections Wrapped with Zero-DOM Overhead Guards
    CEO->>Dev: Execute Stage 2: Automated System-Wide QA Suite
    Dev-->>QA: test-system-wide-integration-qa.ts ready
    QA->>QA: Execute 32-check Automated Validation
    QA-->>CEO: 32/32 PASS Verification
    CEO->>QA: Execute Stage 3: Multi-Viewport Visual Regression Capture
    QA->>QA: Capture Desktop, Tablet, Mobile across routes
    QA-->>CEO: Visual Regression Evidence & Metrics Logged
    CEO->>MD: Stage 4: Submit Final Comprehensive QA Report
```

### Stage Details:
1. **Stage 1 — Universal Section Wrapper Integration:**
   - Integrate `VisualBackgroundLayer` and `SectionVisualWrapper` into `AboutClientView.tsx`, `ServicesClientView.tsx`, `PortfolioClientView.tsx`, `CareersClientView.tsx`, `ProductsClientView.tsx`, `InsightsClientView.tsx`, and `ContactClientView.tsx`.
   - Maintain the strict zero-overhead invariant: when unconfigured, visual wrappers render pure `{children}` without extra wrapper elements.
2. **Stage 2 — Automated System-Wide QA Suite:**
   - Execute `scripts/test-system-wide-integration-qa.ts` verifying all 32 checks across schema, security, media, layouts, motion, styling, coverage, OCC, and reversibility.
3. **Stage 3 — Multi-Viewport Visual Regression & Performance Evidence:**
   - Execute `scripts/capture-final-integration-screenshots.js` capturing Desktop (1280x800), Tablet (768x1024), and Mobile (375x812) evidence for all 8 routes and the admin sections editor.
   - Verify 0 pixel drift against pre-customization baseline screenshots.
4. **Stage 4 — Final Verification Report & MD Submission:**
   - Compile `reports/FINAL_SYSTEM_WIDE_QA_REPORT.md` and mirror to artifact repository.
   - Present final findings for formal Managing Director review.

---

## 7. Mandatory Freeze Notice

> [!IMPORTANT]
> In strict compliance with Managing Director directives, **no integration code modifications, client view changes, or file alterations will occur** until explicit written approval of this plan is received. The platform on `http://localhost:3001` remains healthy, clean, and in its verified baseline state.
