# Milestone 3 Consolidated Master Defect Register

**Document ID:** `NEX-DEFECT-CONSOLIDATED-MS3-001`  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Application Target:** Nexilanka Corporate Website & Enterprise CMS  
**Date:** November 15, 2026  
**Auditor / Authority:** CEO & Executive AI Coordinator, in coordination with Lead QAEngineer  

---

## 1. Defect Severity Definitions & Summary

| Severity Level | Definition | Discovered | Resolved in Milestone 3 | Open / Deferred to Milestone 4 |
| :--- | :--- | :---: | :---: | :---: |
| **CRITICAL (P0)** | Core functional failure, database disconnection, or build failure. | **2** | **2 (DEF-01, DEF-02)** | **0** |
| **HIGH (P1)** | Primary business flow impaired, security/cookie failure, or scope boundary. | **2** | **1 (DEF-03)** | **1 (SEC-03 — M4 Scope Boundary)** |
| **MEDIUM (P2)** | Section omitted from layout, admin sub-routes pending M4, or environment lock. | **4** | **1 (DEF-04)** | **3 (DEF-05, QA-DEF-001, QA-DEF-005)** |
| **LOW (P3)** | Minor cosmetic, UX polish, edge-case rate-limiting alignment, or browser hygiene. | **5** | **0** | **5 (QA-DEF-002, QA-DEF-003, QA-DEF-004, DEF-06, DEF-07)** |
| **TOTAL DEFECTS** | | **13** | **4** | **9 (All Deferred to M4 / Mitigated)** |

---

## 2. Comprehensive Defect-by-Defect Register

### 2.1 Critical & High Defects

#### DEF-01: Seven Inner Pages Connected to CMS
- **Severity:** `CRITICAL (P0)`
- **Affected Subsystem:** `src/app/about`, `/services`, `/portfolio`, `/products`, `/insights`, `/careers`, `/contact`
- **Milestone Scope:** **Milestone 3** (Affects Core Acceptance Criteria)
- **Current Status:** **RESOLVED & QA VERIFIED**
- **Test Performed:** Dynamic heading extraction across 15 sections; draft edit isolation test on `/about` (`about_intro`).
- **Test Result:** **PASS (100%)** — All 15 sections render DB values; zero draft leaks; immediate publish propagation.
- **Evidence:** `reports/evidence/milestone-3-complete-audit/def01_def03_verification.log`
- **Remaining Risk:** None. All 7 pages refactored into async Server Components with graceful fallbacks.

#### DEF-02: Database Slug Mismatches and Missing Sections
- **Severity:** `CRITICAL (P0)`
- **Affected Subsystem:** `data/nexilanka_cms.db`, `src/lib/cms/public.ts`
- **Milestone Scope:** **Milestone 3** (Affects Route Resolution)
- **Current Status:** **RESOLVED & QA VERIFIED**
- **Test Performed:** Slugs updated (`/packages` -> `/careers`, `/blog` -> `/insights`); 8 dual-payload sections added. Total sections expanded from 14 to 22.
- **Test Result:** **PASS (100%)** — 8/8 routes match 1-to-1 between Next.js filesystem and SQLite.
- **Evidence:** `reports/MILESTONE_3_PAGE_BY_PAGE_AUDIT.md`, `data/nexilanka_cms.db`
- **Remaining Risk:** None. Verified against live SQLite schema.

#### DEF-03: PreviewBanner Server-Side Cookie Handling
- **Severity:** `HIGH (P1)`
- **Affected Subsystem:** `src/components/PreviewBanner.tsx`, `src/app/layout.tsx`
- **Milestone Scope:** **Milestone 3** (Affects Preview Mode)
- **Current Status:** **RESOLVED & QA VERIFIED**
- **Test Performed:** Generated preview token; verified `<PreviewBanner />` rendered in HTML with cookie, strictly absent without cookie; verified exit preview clears cookie with HTTP 307.
- **Test Result:** **PASS (100%)**
- **Evidence:** `reports/evidence/milestone-3-complete-audit/def01_def03_verification.log`
- **Remaining Risk:** None. Evaluated entirely server-side; HttpOnly security preserved.

#### SEC-03: Homepage Cards Using Static TypeScript Data Instead of Database Tables
- **Severity:** `HIGH (P1 - Scope Boundary)`
- **Affected Subsystem:** `src/components/HomeClientView.tsx`, `@/data/servicesData.ts`
- **Milestone Scope:** **Milestone 4 Scope** (Does NOT affect Milestone 3 acceptance criteria)
- **Current Status:** **DOCUMENTED & SCHEDULED FOR MILESTONE 4**
- **Test Performed:** Audited card imports; confirmed Section headers are dynamic from `page_sections` while repeating card grids read static TypeScript arrays.
- **Test Result:** **VERIFIED** — Section headers dynamic; individual card CRUD is the core mandate of Milestone 4.
- **Evidence:** `reports/MILESTONE_3_DATABASE_AND_CARD_DATA_AUDIT.md`
- **Remaining Risk:** Low. Fallbacks ensure 100% stable presentation; M4 will wire entity queries.

---

### 2.2 Medium Defects

#### DEF-04: Homepage `stats_counter` Section Rendering
- **Severity:** `MEDIUM (P2)`
- **Affected Subsystem:** `src/components/HomeClientView.tsx` (lines 551–595)
- **Milestone Scope:** **Milestone 3** (Affects 7/7 Homepage Sections)
- **Current Status:** **RESOLVED & QA VERIFIED**
- **Test Performed:** Bound `stats_counter` (ID 6, Order 6) with `badgeText`, `heading`, `subheading`, and `isVisible`. Tested public HTML output.
- **Test Result:** **PASS (100%)** — HTML contains `"MEASURED IMPACT"` and `"Numbers That Reflect Our Commitment"`.
- **Evidence:** `reports/MILESTONE_3_HOMEPAGE_SECTION_VERIFICATION.md`
- **Remaining Risk:** None. All 7 homepage sections verified dynamic.

#### DEF-05: Admin Subroutes Returning 404
- **Severity:** `MEDIUM (P2)`
- **Affected Subsystem:** `src/app/admin/services`, `/pricing`, `/portfolio`, `/products`, `/articles`
- **Milestone Scope:** **Milestone 4 Scope** (Does NOT affect Milestone 3 core section CMS)
- **Current Status:** **DEFERRED TO MILESTONE 4**
- **Recommended Action:** Build dedicated tabular admin managers during Milestone 4 sprints.

#### QA-DEF-001 / SEC-04: Media Upload Not Implemented
- **Severity:** `MEDIUM (P2)`
- **Affected Subsystem:** `src/app/api/admin/media/upload`, `/admin/sections`
- **Milestone Scope:** **Milestone 4 Scope** (Does NOT affect textual CMS)
- **Current Status:** **DEFERRED TO MILESTONE 4**
- **Recommended Action:** Implement `POST /api/admin/media` with `sharp` transcoding during Sprint 4.1.

#### QA-DEF-005: Node ABI 115 Environment Locking
- **Severity:** `MEDIUM (P2 - Operational)`
- **Affected Subsystem:** `node_modules/better-sqlite3/build/Release/better_sqlite3.node`
- **Milestone Scope:** **Milestone 1–3 Operational Hygiene**
- **Current Status:** **MITIGATED & DOCUMENTED**
- **Test Performed:** Validated that prepending `C:\Users\Dell\OpenBot\node20;` to PATH prevents ABI mismatch crashes.
- **Evidence:** Execution scripts and `.nvmrc` documentation.

---

### 2.3 Low Defects

#### QA-DEF-002: Rate Limiter Response Code Alignment on Non-Existent Users
- **Severity:** `LOW (P3)`
- **Milestone Scope:** Milestone 4 Defensive Polish.
- **Current Status:** **DEFERRED TO MILESTONE 4** (Inspect `status.isLocked` in `login/route.ts`).

#### QA-DEF-003: Inbound Corporate Contact Form Lacks Database Inquiry Persistence
- **Severity:** `LOW (P3)`
- **Milestone Scope:** Milestone 4 (Build `contact_inquiries` table & admin inbox).
- **Current Status:** **DEFERRED TO MILESTONE 4**.

#### QA-DEF-004: External Partner Store Hyperlinks Lack Universal `rel="noopener noreferrer"`
- **Severity:** `LOW (P3)`
- **Milestone Scope:** Milestone 4 Polish.
- **Current Status:** **DEFERRED TO MILESTONE 4**.

#### DEF-06: Admin Dashboard Port 3000 Hardcoding
- **Severity:** `LOW (P3)`
- **Milestone Scope:** Milestone 4 Polish.
- **Current Status:** **DEFERRED TO MILESTONE 4** (Replace hardcoded port with relative URL).

#### DEF-07: Navbar/Footer Ignore `site_settings`
- **Severity:** `LOW (P3)`
- **Milestone Scope:** Milestone 4 Polish.
- **Current Status:** **DEFERRED TO MILESTONE 4** (Query `site_settings` in global layout).

---

### 3. Environment & Compatibility Defect Register

#### ENV-EXT-01: React Hydration Mismatch via Third-Party Browser Extension (Urban VPN Proxy)
- **Defect Identifier:** `ENV-EXT-01`
- **Initial Reported Severity:** `HIGH (P1)` (Reported React Hydration Failure on `/admin/login`)
- **Final Classification:** **ENVIRONMENT-SPECIFIC BROWSER EXTENSION COMPATIBILITY ISSUE** (NOT an Application-Side Defect)
- **Affected Route:** `/admin/login` (and potentially any DOM container with `.bg-white` visited in user browser with extension active)
- **Root Cause:** Chrome extension *Urban VPN Proxy* (ID `eppiocemhmnlbhjplcgkofciiegomcon` v5.15.1_0) runs content script `ad-blocker/content.js` at `run_at: "document_start"`. Its skin-ad detector searches `div` containers matching `skinAdsConfig.QUERIES.FULL_DIV_COLLECTION` and injects `bis_skin_checked="1"` directly into the DOM before client-side React 19 hydration. Furthermore, `body` receives `bis_register`. When React 19 hydrates on the client, the unexpected attributes trigger a client-server hydration mismatch error.
- **Independent QA Verification Evidence:**
  - **Reproduction with Urban VPN Active:** Verified and reproduced via automated CDP test (`scripts/qa-reproduce-extension-hydration.js`). Detected 4 hydration mismatch errors with exact attributes (`bis_skin_checked="1"`, `bis_register`). Screenshot: `reports/evidence/hydration-audit/admin_login_urban_vpn_reproduction.png`. Log: `reports/evidence/hydration-audit/console_log_urban_vpn_active.txt`.
  - **Clean Profile Verification:** Verified across clean Chrome profile (`--disable-extensions`) and Incognito. Zero hydration errors, zero console errors, zero unexpected attributes on `/admin/login` and all 8 public routes (`/`, `/services`, `/about`, `/portfolio`, `/products`, `/insights`, `/careers`, `/contact`). Screenshot: `reports/evidence/hydration-audit/admin_login_clean_verified.png`.
  - **Codebase Integrity Confirmation:** Verified 100% absence of workarounds. Zero `suppressHydrationWarning`, zero `ssr: false`, zero removed components.
- **Resolution:** No application code modification required or permitted. User/client environment recommendation: whitelist internal corporate/admin subdomains in extension settings or run administrative portals in a clean profile without invasive DOM-mutating ad-blockers.
- **Current Status:** **CLOSED / VERIFIED BY QA** (COMPLETED)

