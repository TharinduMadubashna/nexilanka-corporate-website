# NEXILANKA INTERNATIONAL (PVT) LTD
## Enterprise Technology & Architecture Division
### Phase 4 Architecture & Compatibility Assessment Plan: Motion & Custom Styling

---

**Document Control:**
- **Product:** Nexilanka Corporate Platform (`nexilanka-corporate-website-dev`)
- **System Scope:** Universal Visual Customization System — Phase 4: Motion & Custom Styling
- **Author:** Chief Executive AI Officer (`CEO`) & Backend/Frontend Engineering Leads
- **Target Environment:** Development Sandbox (`http://localhost:3001`)
- **Protected Environment:** Production (`port 3000`, production SQLite DB, DNS, hosting untouched)
- **Implementation Status:** **FROZEN (PLANNING & COMPATIBILITY ASSESSMENT ONLY — PENDING EXPLICIT MD AUTHORIZATION)**
- **Date & Timestamp:** 2026-11-19T09:42:00+05:30

---

## 1. Executive Summary & Objective

With the formal acceptance of **Phase 3 (Media Components & Responsive Layout Variations)**, the Universal Visual Customization System currently manages:
1. Multi-layer backgrounds (color, gradient, image, video).
2. Contrast-enhancing visual overlays (solid, gradient, opacity, blend modes).
3. Five media presentation types (single image, multi-image gallery with lightbox, touch slider/carousel, video showcase player, image + video combo).
4. Eleven responsive layout variations with untouched defaults.

**Phase 4** represents the final layer of the visual customization architecture:
1. **Motion & Viewport Animation:** High-performance, GPU-accelerated entrance and scroll-triggered animations (fade, slide, zoom, reveal, stagger).
2. **Accessible Motion Governance:** Mandatory `@media (prefers-reduced-motion: reduce)` compliance ensuring zero motion for users with vestibular sensitivities.
3. **Custom Section Styling & Safe Class Tokens:** Scoped padding, border radiuses, color accents, and strictly sanitized Tailwind utility classes (with zero CSS injection / XSS risks).
4. **Preservation of Untouched Invariant:** When unconfigured (`motion.animation = 'none'`, `styling = default`), sections render with zero wrapper classes and zero animation overhead.

---

## 2. Phase 4 Schema Architecture

The `VisualCustomizationConfig` schema in `src/lib/cms/visualConfig.ts` will be cleanly extended without modifying the SQLite database schema:

```typescript
export interface MotionConfig {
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
  durationMs?: number; // 200 to 2000, default 600
  delayMs?: number;    // 0 to 2000, default 0
  easing?: 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
  trigger?: 'viewport' | 'load'; // IntersectionObserver vs immediate
  once?: boolean;      // Trigger once (default true)
}

export interface StylingConfig {
  paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  paddingX?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'default' | 'light' | 'dark' | 'custom';
  headingColorHex?: string;
  bodyColorHex?: string;
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  customClasses?: string; // Strictly sanitized token list
}

export interface VisualCustomizationConfig {
  version: 1;
  background?: BackgroundConfig;
  overlay?: OverlayConfig;
  media?: MediaConfig;
  layout?: LayoutConfig;
  motion?: MotionConfig;   // Phase 4
  styling?: StylingConfig; // Phase 4
}
```

---

## 3. Security Envelope & CSS Injection Guard

Allowing arbitrary CSS injection in a corporate platform introduces significant security vulnerabilities (CSS exfiltration, clickjacking, defacement, unescaped `expression()` or `url()` exploits).

To prevent these risks, Phase 4 enforces a **Two-Tier Security Envelope**:

```mermaid
flowchart TD
    Input["Administrator Custom Input"] --> Parser["Sanitization & Token Parser"]
    Parser --> CheckHex{"Hex Colors?"}
    CheckHex -- Valid #RRGGBB --> AllowHex["Accept Color"]
    CheckHex -- Invalid / Script --> RejectHex["Fallback Default Color"]
    
    Parser --> CheckClasses{"Class Tokens?"}
    CheckClasses -- Allowlisted Tailwind Tokens --> AllowClass["Apply Class Name"]
    CheckClasses -- Unsafe / Script / Arbitrary CSS --> StripClass["Strip Token"]
    
    AllowHex --> Serializer["Safe JSON Serialization"]
    AllowClass --> Serializer
    Serializer --> SQLite[("SQLite custom_styles JSON")]
```

### 3.1 Strict Allowlist for Custom Utility Tokens
Only safe, non-position-breaking Tailwind utility tokens are permitted in `customClasses`:
- Approved prefixes: `border-`, `shadow-`, `opacity-`, `tracking-`, `font-`, `backdrop-`.
- Explicitly blocked tokens: `fixed`, `absolute`, `z-[*]`, `style`, `<script>`, `expression(`, `javascript:`, `url(`, `behavior:`.

### 3.2 Hex Color Sanitization
All custom color overrides (`headingColorHex`, `bodyColorHex`) are validated using `isValidHexColor()` (`/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/`). Any non-conforming string is discarded.

---

## 4. Accessibility & Reduced-Motion Governance

Under **WCAG 2.1 Success Criterion 2.3.3 (Animation from Interactions)**:
- Users with vestibular motion disorders can experience dizziness, nausea, or disorientation from moving interface elements.
- The platform must honor the user's OS-level motion preference.

### Technical Implementation:
```css
@media (prefers-reduced-motion: reduce) {
  .section-motion-animated {
    animation: none !important;
    transition: none !important;
    transform: none !important;
    opacity: 1 !important;
  }
}
```
When `prefers-reduced-motion: reduce` is active:
- All entrance animations immediately resolve to static, fully visible content.
- Video backgrounds pause and fall back to static poster images (as already verified in Phase 2).
- Sliders disable auto-advance transition animations.

---

## 5. Performance & 60fps Frame Budget

To maintain Google Core Web Vitals (INP < 200ms, CLS < 0.1, LCP < 2.5s):
1. **GPU-Only Transforms:** Animations are restricted to `opacity` and `transform` properties (`translate3d`, `scale`).
2. **Zero Layout Thrashing:** Properties that trigger reflow (such as `width`, `height`, `top`, `margin`, `padding`) are strictly forbidden during runtime animation.
3. **Passive Intersection Observers:** Viewport triggers use modern `IntersectionObserver` with `threshold: 0.15` and `once: true` to unobserve elements immediately after animation fires, freeing browser memory.

---

## 6. Implementation Workflow & QA Verification Strategy

Following the mandatory **QA-FIRST Development Policy**:

1. **Step 1: Schema & Validator Extension (`src/lib/cms/visualConfig.ts`)**
   - Add `MotionConfig` and `StylingConfig` types.
   - Extend `createDefaultVisualConfig()` with `motion: { animation: 'none' }` and `styling: { theme: 'default' }`.
   - Implement `sanitizeMotionConfig()` and `sanitizeStylingConfig()`.
2. **Step 2: Component Integration (`SectionVisualWrapper.tsx`)**
   - Wrap section content in lightweight motion container.
   - Apply `IntersectionObserver` trigger with CSS classes.
   - Enforce reduced-motion overrides.
3. **Step 3: Admin Section Editor UI (`src/app/admin/sections/page.tsx`)**
   - Add "Motion & Animation (Phase 4)" control panel (Animation Type, Duration, Delay, Easing, Trigger).
   - Add "Styling & Spacing (Phase 4)" control panel (Padding Y, Padding X, Heading/Body Colors, Border Radius).
   - Update live interactive preview card to demonstrate animation trigger.
4. **Step 4: Independent Automated QA Suite (`scripts/test-phase4-qa.ts`)**
   - Verify schema normalization & defaults (0 DOM overhead).
   - Verify all 10 animation variations.
   - Verify allowlist sanitization on CSS tokens and hex codes.
   - Verify OCC conflict detection and revision tracking.
   - Verify non-destructive reversibility drill (clearing motion/styles preserves 100% of media assets).
5. **Step 5: Multi-Viewport Visual Evidence & Reporting**
   - Capture Desktop, Tablet, and Mobile screenshots.
   - Measure CLS / layout stability metrics.
   - Produce formal QA certification report.

---

## 7. Current Governance Status

> [!IMPORTANT]
> **PHASE 4 IMPLEMENTATION REMAINS STRICTLY FROZEN.**
> No code changes, component modifications, or database updates for Phase 4 will be executed until the Managing Director provides explicit authorization.
> The development environment (`http://localhost:3001`) remains operational and verified.
> The production environment (`port 3000`), production SQLite database, DNS, and live hosting remain completely isolated and untouched.

---

**Submitted By:**
*Lead QA Engineer (`QAEngineer`)* & *Chief Executive AI Officer (`CEO`)*
Nexilanka International (Pvt) Ltd
