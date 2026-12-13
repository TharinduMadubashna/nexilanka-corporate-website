# OPTIONAL SECTION & PORTFOLIO VISUAL CUSTOMIZATION SYSTEM: MASTER ARCHITECTURE & COMPATIBILITY AUDIT PLAN

**Document ID:** `NEXILANKA-ARCH-PLAN-20261119`  
**Date:** November 19, 2026  
**Environment:** Development (`http://localhost:3001`)  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Lead Architect & Lead Dev:** BackendDev & FrontendDev  
**Lead Quality Assurance Engineer:** QAEngineer  
**Executive Authority:** CEO / Managing Director Directive Compliance  
**Lifecycle Status:** `PENDING MANAGING DIRECTOR APPROVAL` (Phase 1 Complete — Zero Implementation Code Written)

---

## 1. Executive Summary & Directive Objectives

In strict compliance with **Section 19 (Mandatory Sequence of Execution) — PHASE 1** of the *Universal Visual Customization System — Final Master Development & QA Directive*, this document delivers the comprehensive architectural design, database schema strategy, component hierarchy, security envelope, and verification matrix for the Universal Visual Customization System.

### Primary Purpose
To provide administrators and editors of the Nexilanka Corporate Platform with rich visual control over page sections and portfolio showcase items without modifying code. The system introduces configurable backgrounds (images, videos, gradients, solid colors, overlays), dynamic media layouts (galleries, sliders, videos, split columns), motion/animations (CSS-driven, reduced-motion compliant), and typography/spacing styling.

### Core Architecture Principles
1. **Zero-Breaking-Change Guarantee:** All customization fields are optional and default to `original` / `none` / `existing`. Existing public pages and sections render identically to the pre-customization baseline if unconfigured or reset.
2. **Deterministic OCC & Revision History Preservation:** All visual configurations participate in the existing Optimistic Concurrency Control (`concurrency_token`) and dual-payload draft/publish architecture (`content_revisions`).
3. **No External Heavy Dependencies:** High-performance, lightweight CSS keyframes and native browser primitives (`IntersectionObserver`, HTML5 `<video>`, CSS Grid/Flexbox) are utilized rather than introducing heavy third-party animation runtimes.
4. **Strict Security Envelope:** All user-supplied media URLs, video embeds, and custom classes undergo strict validation, protocol allowlisting (`https://`, `/uploads/`), and CSS token sanitization to prevent XSS.

---

## 2. Audit Findings of Existing System Architecture

### 2.1 Existing Section Storage & Schema Audit
- **Table:** `page_sections` (SQLite, 22 active rows across 8 pages)
- **Current Columns:**
  - `id` (INTEGER PRIMARY KEY)
  - `page_id` (INTEGER REFERENCES `pages(id)`)
  - `section_key` (TEXT: `hero`, `services_overview`, `featured_products`, `portfolio_preview`, `why_choose_us`, `stats_counter`, `cta_banner`, etc.)
  - `section_name` (TEXT)
  - `published_heading`, `published_subheading`, `published_badge_text`, `published_content_body`, `published_primary_cta_label`, `published_primary_cta_url`, `published_secondary_cta_label`, `published_secondary_cta_url`, `published_display_order`, `published_is_visible`
  - `published_custom_styles` (TEXT, Nullable)
  - `draft_heading`, `draft_subheading`, `draft_badge_text`, `draft_content_body`, `draft_primary_cta_label`, `draft_primary_cta_url`, `draft_secondary_cta_label`, `draft_secondary_cta_url`, `draft_display_order`, `draft_is_visible`
  - `draft_custom_styles` (TEXT, Nullable)
  - `concurrency_token`, `has_unpublished_changes`, `last_published_at`, `draft_updated_at`
- **Key Finding:**
  The `published_custom_styles` and `draft_custom_styles` columns **already exist** in SQLite and are fully integrated into `src/lib/cms/sections.ts` (draft updates, publish transactions, discard actions, revision snapshots, and rollbacks).
  Currently, 19 of 22 sections have `null` for `custom_styles`, while 3 sections hold a legacy single image URL (`/uploads/...`).
  **Conclusion:** By utilizing `published_custom_styles` and `draft_custom_styles` to store a structured, versioned JSON payload (`VisualCustomizationConfig`), **ZERO DDL SCHEMA MODIFICATIONS** are required on `page_sections`. Backward compatibility is preserved by normalizing legacy string values on the fly.

### 2.2 Existing Public Rendering Architecture Audit
- **Public Query Layer:** `src/lib/cms/public.ts`
  - `getPageSections(slug, isPreview)` fetches published or draft sections ordered by `display_order`.
  - Maps `custom_styles` to `customStyles: string | null`.
- **Public Views:**
  - `src/components/HomeClientView.tsx` (Homepage sections: Hero, Services, Products, Portfolio, Why Us, Stats, CTA).
  - Page-specific views (`src/app/about/page.tsx`, `src/app/services/page.tsx`, `src/app/careers/page.tsx`, etc.).
- **Rendering Pattern:**
  Sections currently hardcode container classes (e.g. `bg-gradient-to-b from-blue-50/70 via-white to-brand-bg pt-16 pb-28 border-b border-slate-200`) and layout structures.
  **Conclusion:** We will introduce a lightweight wrapper component `<SectionVisualWrapper>` that inspects the section's `customStyles`. If null or `type: 'original'`, it renders the existing default markup unchanged. If configured, it applies the dynamic background layer, layout grid, media element, overlay, and animation classes cleanly.

### 2.3 Existing Media Library Integration Audit
- **Modal Component:** `src/components/MediaPickerModal.tsx`
- **Upload Endpoint:** `POST /api/admin/media/upload` (Validated 17/17 QA PASS with `getClientCsrfToken()` and `multipart/form-data`).
- **Media Browsing Endpoint:** `GET /api/admin/media?mimeType=...&search=...`
- **Key Finding:**
  `MediaPickerModal` supports selecting any uploaded asset and provides `{ file_path, mime_type, alt_text }`. It can be immediately wired into the new visual customization controls for background images, poster images, single media, galleries, and videos.

### 2.4 Existing Portfolio Showcase Audit
- **Table:** `portfolio_projects` (SQLite, 6 active case studies)
- **Current Columns:**
  - `id`, `project_code`, `category`, `service_code`, `accent_color`, `mockup_preset`
  - Dual-payload: `published_title`, `published_tagline`, `published_description`, `published_badge_label`, `published_tags`, `published_deliverables`, `published_stats`, `published_display_order`, `published_is_visible` (and matching `draft_*` fields)
  - `concurrency_token`, `has_unpublished_changes`, `last_published_at`, `draft_updated_at`
- **Public View:** `src/components/ProjectMockup.tsx` and `src/components/PortfolioClientView.tsx`
- **Key Finding:**
  `portfolio_projects` does not currently have a `custom_styles` column.
  **Strategy:** Add two nullable columns to `portfolio_projects`:
  - `published_visual_config TEXT`
  - `draft_visual_config TEXT`
  via a safe, non-destructive migration script (`scripts/migrate-portfolio-visual-config.ts`), or store visual overrides in the existing dual-payload metadata. Adding the dedicated columns is the cleanest and most robust approach.

---

## 3. Universal Visual Customization Schema Specification

The `VisualCustomizationConfig` JSON object stored in `custom_styles` adheres to a strict TypeScript schema with versioning:

```typescript
export interface VisualCustomizationConfig {
  version: 1;
  
  // 1. Background Configuration
  background?: {
    type: 'original' | 'image' | 'video' | 'color' | 'gradient';
    // Image Background Settings
    imageUrl?: string;
    imagePosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
    imageSize?: 'cover' | 'contain' | 'auto';
    imageRepeat?: 'no-repeat' | 'repeat';
    imageAttachment?: 'scroll' | 'fixed'; // parallax effect
    
    // Video Background Settings
    videoUrl?: string; // MP4 / WebM direct URL or local /uploads/
    videoPosterUrl?: string; // Fallback poster image
    videoLoop?: boolean; // default true
    videoMuted?: boolean; // default true (mandatory for autoplay)
    videoAutoplay?: boolean; // default true
    videoPlaysInline?: boolean; // default true
    
    // Solid Color Settings
    colorHex?: string; // e.g. '#004B7A'
    
    // Gradient Settings
    gradientDirection?: 'to-r' | 'to-b' | 'to-br' | 'to-tr' | 'radial';
    gradientFrom?: string; // Hex color
    gradientVia?: string; // Optional Hex color
    gradientTo?: string; // Hex color
    gradientPreset?: 'corporate-blue' | 'cyber-dark' | 'sunset-glow' | 'emerald-depth' | 'custom';
  };

  // 2. Overlay Layer
  overlay?: {
    enabled: boolean;
    type: 'solid' | 'gradient';
    colorHex?: string;
    gradientFrom?: string;
    gradientTo?: string;
    opacity: number; // 0 to 100
    blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten';
  };

  // 3. Media Presentation Layer
  media?: {
    type: 'none' | 'image' | 'gallery' | 'slider' | 'video' | 'image_video_combo';
    
    // Single Image
    imageUrl?: string;
    imageAlt?: string;
    imageCaption?: string;
    aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '21/9';
    roundedCorners?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
    shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    
    // Gallery / Slider Items
    galleryItems?: Array<{
      url: string;
      alt?: string;
      caption?: string;
    }>;
    sliderAutoplay?: boolean;
    sliderIntervalMs?: number;
    sliderShowDots?: boolean;
    sliderShowArrows?: boolean;
    
    // Video Showcase
    videoUrl?: string; // Self-hosted or YouTube / Vimeo embed
    videoPosterUrl?: string;
    videoAspectRatio?: '16/9' | '4/3' | '21/9';
    videoControls?: boolean;
    videoAutoplay?: boolean;
    videoLoop?: boolean;
    
    // Image + Video Combo
    comboSecondaryUrl?: string;
  };

  // 4. Layout Variation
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

  // 5. Motion & Animation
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
    durationMs: number; // 200 to 2000, default 600
    delayMs: number; // 0 to 2000, default 0
    easing: 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
    trigger: 'viewport' | 'load';
  };

  // 6. Custom Styling Overrides
  styling?: {
    paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    paddingX?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    theme?: 'default' | 'light' | 'dark' | 'custom';
    headingColor?: string;
    bodyColor?: string;
    borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    customClasses?: string; // Sanitized Tailwind / CSS class tokens
  };
}
```

---

## 4. Normalization & Backward Compatibility Engine

To guarantee zero regression on legacy records, a resilient parser is defined in `src/lib/cms/visualConfig.ts`:

```typescript
export function parseVisualConfig(raw: string | null | undefined): VisualCustomizationConfig {
  if (!raw || raw.trim() === '') {
    return createDefaultVisualConfig();
  }

  // Handle legacy string values (e.g. a plain image URL stored previously)
  if (!raw.trim().startsWith('{')) {
    return {
      version: 1,
      background: {
        type: 'image',
        imageUrl: raw.trim(),
        imageSize: 'cover',
        imagePosition: 'center',
        imageRepeat: 'no-repeat',
        imageAttachment: 'scroll',
      },
      layout: { variant: 'existing' },
      motion: { animation: 'none', durationMs: 600, delayMs: 0, easing: 'ease', trigger: 'viewport' },
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed.version === 1) {
      return sanitizeVisualConfig(parsed);
    }
    return createDefaultVisualConfig();
  } catch {
    return createDefaultVisualConfig();
  }
}

export function createDefaultVisualConfig(): VisualCustomizationConfig {
  return {
    version: 1,
    background: { type: 'original' },
    media: { type: 'none' },
    layout: { variant: 'existing' },
    motion: { animation: 'none', durationMs: 600, delayMs: 0, easing: 'ease', trigger: 'viewport' },
    styling: { theme: 'default' },
  };
}
```

### Invariant Proof
When `parseVisualConfig` evaluates an uncustomized section (`raw = null`), it yields:
- `background.type = 'original'` $\rightarrow$ Zero background classes injected. Default CSS gradients and borders are rendered.
- `media.type = 'none'` $\rightarrow$ Zero media components inserted. Default section layout untouched.
- `layout.variant = 'existing'` $\rightarrow$ Default section DOM structure and ordering intact.
- `motion.animation = 'none'` $\rightarrow$ Zero animation transforms applied.

---

## 5. Security Envelope & XSS Mitigation

1. **Protocol Allowlisting for Media & Videos:**
   - URLs must begin with `/uploads/`, `http://localhost`, or `https://`.
   - Disallowed: `javascript:`, `data:text/html`, `vbscript:`, inline execution vectors.
   - Video embeds are restricted to trusted domains: `youtube.com`, `youtube-nocookie.com`, `player.vimeo.com`, or local `/uploads/`.
2. **CSS Custom Class Tokenization & Sanitization:**
   - User-supplied `customClasses` strings are parsed against a strict regex allowlist `^[a-zA-Z0-9_\-\:\[\]\/\#\%\.]+$`.
   - Any token containing `<script>`, `expression(`, `url(`, `onerror`, or semicolon statement chaining is rejected and stripped.
3. **Optimistic Concurrency Control (OCC):**
   - Updates submit `concurrency_token`. If another editor saved concurrently, HTTP 409 Conflict is returned.
4. **Audit Logging:**
   - Every visual customization update, publish, and rollback is logged in `admin_audit_logs` with admin ID, action type, IP address, and target section key.

---

## 6. Detailed Phase-by-Phase Implementation Roadmap

Upon receiving explicit Managing Director authorization, implementation will proceed through the following phases:

```
[Phase 1: Architecture Audit] -> [MD APPROVAL GATE] -> [Phase 2: Backgrounds] -> [Phase 3: Media & Layout] -> [Phase 4: Motion & Styles] -> [Phase 5: Portfolio Integration] -> [Phase 6: Final QA & Regression]
```

### Phase 2: Background Customization & Overlays
- **Module:** `src/components/cms/VisualBackgroundLayer.tsx`
- **UI:** Visual Customization tab inside Section Editor (`src/app/admin/sections/page.tsx`).
- **Features:**
  - Background selector: Original, Image (Media Library integration), Video (URL, poster, muted autoplay), Solid Color, Gradient (presets + custom hex).
  - Overlay editor: Color, gradient, opacity slider (0-100%), blend modes.
  - Live interactive preview in admin modal.

### Phase 3: Media & Layout Options
- **Module:** `src/components/cms/SectionMediaRenderer.tsx` and `src/components/cms/SectionVisualWrapper.tsx`
- **Features:**
  - Section media types: Single Image, Gallery (thumbnails + lightbox), Slider (swiping + auto-advance), Video Showcase, Image+Video combo.
  - 11 layout variations: Content Left / Media Right, Content Right / Media Left, Split 50/50, 60/40, 40/60, Stacked Above/Below, Full Width Banner, Card Grid.
  - Responsive stacking rules (mobile breakpoint 768px).

### Phase 4: Motion, Animations & Typography Styling
- **Module:** `src/components/cms/MotionWrapper.tsx` and CSS animations in `src/app/globals.css`.
- **Features:**
  - CSS animations: `fade-in`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `zoom-in`, `reveal`, `stagger`.
  - IntersectionObserver trigger on scroll with configurable duration (200-2000ms), delay, and easing.
  - Mandatory `@media (prefers-reduced-motion: reduce)` override to prevent vestibular motion sickness.
  - Typography theme toggles (`light`, `dark`, custom heading colors) and padding controls.

### Phase 5: Portfolio Showcase Integration
- **Database:** Non-destructive column addition to `portfolio_projects`: `published_visual_config` and `draft_visual_config`.
- **UI:** Integration into `src/app/admin/portfolio/page.tsx`.
- **Public View:** Update `src/components/ProjectMockup.tsx` and `src/components/PortfolioClientView.tsx` to respect custom hero backgrounds, project card accent overrides, and showcase media (mockup, custom image, video demo, gallery).

### Phase 6: Comprehensive Multi-Viewport QA & Regression Audit
- Multi-viewport visual verification (375px mobile, 768px tablet, 1280px desktop).
- 100% backward compatibility regression testing: prove all 22 default sections render identically to baseline.
- OCC conflict testing, revision rollback verification, and Core Web Vitals performance benchmarks.

---

## 7. Independent QA Test Plan & Acceptance Criteria

| Test Suite | Scenario | Acceptance Criteria |
| :--- | :--- | :--- |
| **QA-VIS-01** | Default Section Rendering (Zero Config) | Renders 100% identical to baseline; no layout shift; 0 console errors |
| **QA-VIS-02** | Image Background with Parallax/Fixed | Correct background image rendered; cover sizing; fixed attachment verified |
| **QA-VIS-03** | Video Background with Muted Autoplay | Video plays inline; muted attribute present; poster image fallback on mobile |
| **QA-VIS-04** | Gradient Background & Color Presets | Correct CSS gradient classes generated; color stops verified |
| **QA-VIS-05** | Overlay Layer & Blend Modes | Semi-transparent overlay rendered with requested opacity and mix-blend-mode |
| **QA-VIS-06** | Layout Switch (Content Left / Media Right) | Desktop renders 2 columns; Mobile (<768px) stacks cleanly into 1 column |
| **QA-VIS-07** | Gallery & Slider Functionality | Gallery renders thumbnails; Slider advances slides with navigation dots |
| **QA-VIS-08** | Motion & Intersection Observer | Animation triggers smoothly on scroll; duration and delay adhere to config |
| **QA-VIS-09** | Prefers-Reduced-Motion Compliance | When reduced-motion enabled, animations resolve instantly with zero motion |
| **QA-VIS-10** | Reversibility / "Reset to Default" | Clicking reset clears visual config, restoring original design immediately |
| **QA-VIS-11** | Draft / Publish / Discard Isolation | Draft changes visible in Admin/Preview only; Public sees published config |
| **QA-VIS-12** | OCC Concurrency Conflict | Stale concurrency token rejected with HTTP 409 and user warning |
| **QA-VIS-13** | Revision Rollback Drill | Restoring a prior revision cleanly restores its visual config |
| **QA-VIS-14** | XSS & Sanitization Security | Malicious URLs (`javascript:`) and illegal class characters stripped/rejected |
| **QA-VIS-15** | Multi-Viewport Visual Parity | Verified clean across 375px, 768px, and 1280px viewports with screenshot evidence |

---

## 8. Verification Sign-Off & Approval Request

- **Lead Backend Developer (BackendDev):** Architecture audited. Existing database schema and OCC transactions are 100% compatible with structured visual config. **READY FOR APPROVAL.**
- **Lead Frontend Developer (FrontendDev):** Component hierarchy and CSS keyframe motion strategy designed for zero layout shifts and maximum performance. **READY FOR APPROVAL.**
- **Lead QA Engineer (QAEngineer):** Pre-customization backup verified (8/8 PASS). 15-point acceptance criteria matrix defined. **READY FOR APPROVAL.**
- **CEO Executive Status:** **STEP 0 AND PHASE 1 COMPLETE.** No implementation code written. Awaiting explicit Managing Director authorization to commence Phase 2.
