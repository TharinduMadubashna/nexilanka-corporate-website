# PHASE 3: MEDIA & LAYOUT CUSTOMIZATION — ARCHITECTURE & COMPATIBILITY ASSESSMENT PLAN

**Document ID:** `NEXILANKA-PLAN-PHASE3-20261119`  
**Date:** November 19, 2026  
**Environment:** Development (`http://localhost:3001`)  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Lead Architect & Lead Dev:** BackendDev & FrontendDev  
**Verification Auditor:** QAEngineer (Independent Lead QA)  
**Executive Authority:** CEO / Managing Director Directive Compliance  
**Lifecycle Status:** `PLANNING & ASSESSMENT ONLY — IMPLEMENTATION STRICTLY FROZEN`  

---

## 1. Executive Summary & Objective

In compliance with **MD DECISION — PHASE 3 PREPARATION AUTHORIZED**, this document establishes the technical blueprint, component hierarchy, schema extension strategy, and QA verification matrix for **Phase 3 — Media & Layout Customization**.

**IMPLEMENTATION RESTRICTION NOTICE:** In strict adherence to executive governance, **ZERO IMPLEMENTATION CODE IS WRITTEN IN THIS PHASE**. Implementation remains 100% frozen until explicit, separate Managing Director authorization is received.

---

## 2. Phase 3 Scope & Capabilities Specification

### 2.1 Media Types Specification (`MediaConfig`)
Phase 3 enables administrators to attach rich media elements directly into any page section:

```typescript
export interface MediaItem {
  url: string;
  alt?: string;
  caption?: string;
}

export interface MediaConfig {
  type: 'none' | 'image' | 'gallery' | 'slider' | 'video' | 'image_video_combo';
  
  // Single Image Settings
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '21/9';
  roundedCorners?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  
  // Gallery / Slider Settings
  galleryItems?: MediaItem[];
  sliderAutoplay?: boolean;
  sliderIntervalMs?: number; // 2000 to 10000ms, default 4000
  sliderShowDots?: boolean;
  sliderShowArrows?: boolean;
  
  // Video Showcase Settings
  videoUrl?: string; // Self-hosted /uploads/ or allowlisted external MP4/WebM
  videoPosterUrl?: string;
  videoAspectRatio?: '16/9' | '4/3' | '21/9';
  videoControls?: boolean;
  videoAutoplay?: boolean;
  videoLoop?: boolean;
  
  // Image + Video Combo
  comboSecondaryUrl?: string;
}
```

### 2.2 Layout Variations Specification (`LayoutConfig`)
Phase 3 provides 11 distinct, fully responsive layout variations:

```typescript
export type LayoutVariant =
  | 'existing'                          // Default: 100% original baseline markup
  | 'content_left_media_right'          // 2-column: content left, media right (stacks on mobile)
  | 'content_right_media_left'          // 2-column: media left, content right (stacks on mobile)
  | 'content_above_media_below'         // Centered content top, media spanning below
  | 'media_above_content_below'         // Media hero banner top, content below
  | 'media_background_content_overlay'  // Full-width media canvas, frosted card overlay
  | 'split_50_50'                       // Equal 50/50 two-column grid
  | 'split_60_40'                       // Content 60%, media 40%
  | 'split_40_60'                       // Media 40%, content 60%
  | 'card_grid'                         // Multi-column responsive card arrangement
  | 'full_width_banner'                 // Full-width wide banner with centered text
  | 'compact_row';                      // Dense horizontal summary row

export interface LayoutConfig {
  variant: LayoutVariant;
  verticalAlignment?: 'top' | 'center' | 'bottom';
  containerMaxWidth?: 'default' | 'narrow' | 'standard' | 'wide' | 'full';
  reverseOnMobile?: boolean; // Invert stacking order on mobile viewports (<768px)
}
```

---

## 3. Architecture & Component Hierarchy

### 3.1 Zero-Schema Database Compatibility
Continuing the proven architectural pattern of Phase 2, Phase 3 settings will be serialized into the existing `draft_custom_styles` and `published_custom_styles` text columns in `page_sections`.
- **Zero database migrations** required.
- Full compatibility with existing Optimistic Concurrency Control (`concurrency_token`), draft/publish isolation, revision snapshots (`content_revisions`), and audit logging (`admin_audit_logs`).

### 3.2 Component Architecture
1. **`<SectionMediaRenderer config={mediaConfig} />`:**
   - Pure presentational component that renders the appropriate media asset (single image with aspect ratio/shadow, lightweight touch-friendly slider with CSS scroll snap, CSS grid thumbnail gallery with accessible lightbox, or HTML5 video player).
   - Zero heavy external dependencies: leverages native CSS scroll snap and `IntersectionObserver`.
2. **`<SectionVisualWrapper config={visualConfig} mediaNode={...}>`:**
   - Wraps section content and media into the designated layout grid.
   - **Baseline Invariant:** If `config.layout.variant === 'existing'` and `config.media.type === 'none'`, the wrapper directly renders `{children}` with **zero wrapping markup and zero DOM overhead**.
3. **Section Editor UI Panel (`src/app/admin/sections/page.tsx`):**
   - Media Type selector (Single Image, Gallery, Slider, Video Showcase, Combo).
   - Layout Variant visual picker with miniature layout wireframe diagrams.
   - Gallery multi-item manager (add, remove, reorder, assign alt text).
   - Slider controls (autoplay toggle, interval slider, dot/arrow controls).

---

## 4. Security & Performance Envelope

1. **Explicit Approved-Host Allowlist:** All gallery items, slider slides, and video showcase URLs will strictly validate against `isAllowedMediaUrl()`. Untrusted external domains and script injection vectors will be rejected.
2. **Zero Layout Shift (CLS):** Media components will explicitly declare aspect ratio containers (`aspect-video`, `aspect-square`, `aspect-[21/9]`) to ensure zero cumulative layout shift during progressive image/video loading.
3. **Core Web Vitals & Lazy Loading:** Gallery thumbnails and slider images beyond the active slide will utilize native `loading="lazy"` and `decoding="async"`.

---

## 5. Phase 3 Independent QA Test Plan (10 Scenarios)

| Test Suite | Scenario | Acceptance Criteria |
| :--- | :--- | :--- |
| `QA-P3-01` | Default Invariant (Existing Layout & No Media) | Markup renders 100% identical to Phase 2 baseline; 0 layout shift |
| `QA-P3-02` | Single Image Media Rendering | Aspect ratio, rounded corners, and shadow classes applied accurately |
| `QA-P3-03` | Multi-Image Gallery Grid & Lightbox | Thumbnails render in responsive grid; clicking thumbnail triggers full-res modal |
| `QA-P3-04` | Touch-Enabled Image Slider | Smooth CSS scroll-snap transitions; auto-advance interval operates reliably |
| `QA-P3-05` | Video Showcase Player | Native HTML5 video player with controls, poster image, and aspect ratio |
| `QA-P3-06` | Two-Column Layouts (Left/Right & Split) | Desktop renders 2 columns (50/50, 60/40, 40/60); Mobile (<768px) stacks vertically |
| `QA-P3-07` | Stacked Layouts (Above/Below) | Content centered above/below media with standard enterprise margins |
| `QA-P3-08` | Media Background with Content Overlay | Media rendered as canvas with frosted glass card overlay containing text |
| `QA-P3-09` | Host Allowlist Security on Galleries | Non-allowlisted URLs in gallery or slider rejected with validation notice |
| `QA-P3-10` | Non-Destructive Reset to Default | Reset clears media and layout back to `existing` without affecting section text |

---

## 6. Implementation Readiness & Approval Request

- **Lead Backend Developer (BackendDev):** Serialization schema designed; zero database alterations needed. **READY.**
- **Lead Frontend Developer (FrontendDev):** Component tree mapped with CSS scroll-snap and zero CLS guarantees. **READY.**
- **Lead QA Engineer (QAEngineer):** 10-point test matrix defined. Baseline regression suite established. **READY.**
- **CEO Executive Governance Notice:** Phase 3 planning is 100% complete. In strict adherence to your instructions, **IMPLEMENTATION CODE IS FROZEN** until your explicit approval is granted.
