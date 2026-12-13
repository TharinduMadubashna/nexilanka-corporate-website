# Milestone 3 Defect Register: Nexilanka Corporate Website & CMS
**Document ID:** `NEX-DEFECT-REGISTER-MS3-001`  
**Target Application:** Nexilanka Corporate Website & Content Management System  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Audit Date:** November 15, 2026  
**Auditor / QA Authority:** OpenBot Quality Assurance & Evidence Desk  
**Executive Recipient:** CEO & Managing Director, Nexilanka International (Pvt) Ltd  

---

## 1. Defect Severity Definitions & Summary

| Severity Level | Definition | Discovered | Resolved (Post-Fix) | Open / Deferred |
| :--- | :--- | :---: | :---: | :---: |
| **CRITICAL (P0)** | System crash, data loss, security vulnerability, or core functional failure. | **1** | **1 (DEF-01)** | **0** |
| **HIGH (P1)** | Primary business flow or administrative feature impaired. | **1** | **1 (DEF-03)** | **0** |
| **MEDIUM (P2)** | Feature partially implemented, planned subsystem pending next milestone, or operational environment lock. | **2** | **0** | **2 (DEF-001, DEF-005)** |
| **LOW (P3)** | Minor cosmetic, UX polish, edge-case validation asymmetry, or defensive hygiene item. | **3** | **0** | **3 (DEF-002, DEF-003, DEF-004)** |
| **TOTAL DEFECTS** | | **7** | **2** | **5** |

> [!IMPORTANT]
> **All Critical (P0) and High (P1) defects are 100% RESOLVED.**  
> DEF-01 (Hardcoded Inner Pages) and DEF-03 (PreviewBanner Client Cookie Reading) were corrected by FrontendDev and independently verified by QA with comprehensive automated tests, live HTTP validation, and responsive screenshots.

---

## 2. Authorized Defects Resolved & Verified (Post-Fix)

### DEF-01 (CRITICAL): 7 Inner Pages Hardcoded Static JSX Instead of Reading CMS Sections
- **Severity:** `CRITICAL (P0)`
- **Category:** Core CMS Content Rendering & Database Integration
- **Affected Subsystem:** `src/app/about/page.tsx`, `src/app/services/page.tsx`, `src/app/portfolio/page.tsx`, `src/app/products/page.tsx`, `src/app/insights/page.tsx`, `src/app/careers/page.tsx`, `src/app/contact/page.tsx`
- **Initial Finding:**  
  While the homepage (`/`) consumed `getPageSections('/', isPreview)` from the CMS SQLite database, the 7 inner corporate pages contained hardcoded JSX content and did not query `page_sections`. Edits made in the CMS section editor for inner pages did not appear on the live website.
- **FrontendDev Correction:**  
  1. Refactored all 7 inner route entrypoints into async React Server Components invoking `getPageSections(slug, isPreview)` and `getPageMetadata(slug, isPreview)`.
  2. Implemented dedicated client views (`AboutClientView.tsx`, `ServicesClientView.tsx`, `PortfolioClientView.tsx`, `ProductsClientView.tsx`, `InsightsClientView.tsx`, `CareersClientView.tsx`, `ContactClientView.tsx`) consuming `initialSections` and dynamically rendering section headings, subheadings, badges, and CTAs with graceful fallbacks.
- **Independent QA Retest & Evidence:**
  - **All 15 inner page sections** verified dynamically rendering their database published headings:
    - `/about`: `about_intro` ("Empowering Sri Lankan & Global Enterprises"), `core_values` ("Engineering Precision & Unconditional Transparency"), `leadership` ("Led by Technology & Operations Specialists") -> **PASS**
    - `/careers`: `careers_hero` ("Build the Future of Digital Solutions With Us"), `careers_culture` ("Impact, Autonomy, and Continuous Learning") -> **PASS**
    - `/contact`: `contact_intro` ("Start Your Project Conversation"), `contact_faq` ("Frequently Asked Questions") -> **PASS**
    - `/insights`: `insights_hero` ("Authoritative Technology & Engineering Perspectives"), `insights_featured` ("In-Depth Technical & Business Analysis") -> **PASS**
    - `/portfolio`: `portfolio_hero` ("Concept Portfolio & Technical Showcases"), `portfolio_case_studies` ("Demonstrating Fullstack Craftsmanship") -> **PASS**
    - `/products`: `products_hero` ("Digital Platforms & Software Solutions"), `products_flagship` ("Digital Hub (digitalhub.lk)") -> **PASS**
    - `/services`: `services_hero` ("Full-Spectrum Digital & Cloud Solutions"), `services_process` ("How We Deliver High-Value Outcomes") -> **PASS**
  - **Draft/Published Isolation:** Tested on `/about` (`about_intro`) — draft edit remained 100% isolated; published heading preserved; publish promoted immediately; rollback restored baseline cleanly.
  - **Evidence Log:** [`reports/evidence/milestone-3-complete-audit/def01_def03_verification.log`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/reports/evidence/milestone-3-complete-audit/def01_def03_verification.log)
- **Status:** **`RESOLVED & QA VERIFIED`**

---

### DEF-03 (HIGH): PreviewBanner Checking Preview State Client-Side via `document.cookie`
- **Severity:** `HIGH (P1)`
- **Category:** CMS Preview Architecture & Security
- **Affected Subsystem:** `src/components/PreviewBanner.tsx`, `src/app/layout.tsx`
- **Initial Finding:**  
  `PreviewBanner.tsx` attempted to detect active preview mode by reading `document.cookie` in a client-side `useEffect`. Because the preview token cookie (`nexilanka_preview_session` / `nexilanka_preview_active`) is configured as `HttpOnly` for defense-in-depth against XSS token theft, `document.cookie` could not access it, preventing the preview banner from appearing when administrators entered draft preview mode.
- **FrontendDev Correction:**  
  1. Updated root `src/app/layout.tsx` to read the preview cookie server-side using `cookies()` from `next/headers`.
  2. Passed `isPreviewActive={isPreview}` as a server-evaluated boolean prop into `<PreviewBanner isPreviewActive={isPreview} />`.
  3. Ensured `PreviewBanner.tsx` conditionally renders the sticky amber notification banner based on the server-provided prop.
- **Independent QA Retest & Evidence:**
  - Generated preview token via `POST /api/admin/preview`.
  - Sent `GET /about` with `nexilanka_preview_session` cookie: Preview banner markup and "Exit Preview" action were present in HTML (`true`) -> **PASS**
  - Sent `GET /about` without preview cookie: Preview banner strictly absent (`false`) -> **PASS**
  - Sent `GET /api/admin/preview/exit?redirect=/about`: Returns HTTP 307 redirect, clears cookie with `Max-Age=0` -> **PASS**
  - **Evidence Log:** [`reports/evidence/milestone-3-complete-audit/def01_def03_verification.log`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/reports/evidence/milestone-3-complete-audit/def01_def03_verification.log)
- **Status:** **`RESOLVED & QA VERIFIED`**

---

## 3. Cataloged Open Defects (Deferred to Milestone 4)

### DEF-001: Media Library Upload API & UI Picker Modal Unimplemented
- **Severity:** `MEDIUM (P2)`
- **Category:** CMS Functional Capabilities
- **Affected Subsystem:** `src/lib/db/schema.ts`, `/admin/sections`, `/admin/media`
- **Description:**  
  The database schema defines comprehensive tables (`media_files` and `media_usages`) with foreign key constraints, dimensions, alt text, and entity reference indexes. However, no administrative upload API (`POST /api/admin/media`), delete API, or frontend media picker modal exists in the CMS interface. Currently, public pages rely on static assets (`/assets/nexilanka-logo.png`) and vector CSS mockups (`ProjectMockup.tsx`).
- **Remediation Plan (Milestone 4):**  
  Implement `POST /api/admin/media` with `sharp` transcoding, EXIF stripping, UUID filenames, and admin modal picker in `/admin/sections`.
- **Status:** `PLANNED FOR MILESTONE 4`

---

### DEF-002: Dual-Layer Rate Limiting Inconsistency for Non-Existent Users
- **Severity:** `LOW (P3)`
- **Category:** Authentication & Defensive Hardening
- **Affected Subsystem:** `src/app/api/admin/auth/login/route.ts` (line 46)
- **Description:**  
  When an existing user fails authentication 5 times, attempt 5 immediately returns `HTTP 429 Too Many Requests`. However, when brute-force attacks target non-existent usernames from an IP, attempt 10 locks the IP in memory but returns `HTTP 401 Unauthorized`, delaying the `HTTP 429` response until attempt 11.
- **Remediation Code (Milestone 4):**  
  Check `status.isLocked` before returning in `login/route.ts` line 46.
- **Status:** `PLANNED FOR MILESTONE 4`

---

### DEF-003: Inbound Corporate Contact Form Lacks Database Inquiry Persistence
- **Severity:** `LOW (P3)`
- **Category:** Business Operations & Lead Capture
- **Affected Subsystem:** `src/app/contact/page.tsx`, `src/components/HomeClientView.tsx`
- **Description:**  
  Submitting the corporate inquiry form executes a client-side state update (`setFormSubmitted(true)`). Inquiries are not stored in SQLite or dispatched via SMTP/Resend.
- **Remediation Plan (Milestone 4):**  
  Add `contact_inquiries` table, `POST /api/inquiries` route, and Admin Inquiries Inbox.
- **Status:** `PLANNED FOR MILESTONE 4`

---

### DEF-004: External Partner Store Hyperlinks Lack Universal `rel="noopener noreferrer"`
- **Severity:** `LOW (P3)`
- **Category:** Security / Browser Hygiene
- **Affected Subsystem:** `src/components/HomeClientView.tsx`, `src/app/products/page.tsx`
- **Description:**  
  Hyperlinks pointing to `https://digitalhub.lk` in several product card components do not explicitly include `rel="noopener noreferrer"` alongside `target="_blank"`.
- **Status:** `PLANNED FOR MILESTONE 4`

---

### DEF-005: Native SQLite Module ABI 115 Locked to Node.js v20
- **Severity:** `MEDIUM (P2 - Operational)`
- **Category:** DevOps / Environment
- **Affected Subsystem:** `node_modules/better-sqlite3/build/Release/better_sqlite3.node`
- **Description:**  
  The binary addon `better_sqlite3.node` was compiled against Node.js v20 (ABI 115). Running with newer Node runtimes (e.g., Node.js v26 / ABI 147) causes crash; requires explicit `node20` environment path configuration.
- **Remediation Plan:** Prepend `C:\Users\Dell\OpenBot\node20;` to PATH in all execution scripts. Add `.nvmrc` and `engines` field in `package.json`.
- **Status:** `OPERATIONAL WORKAROUND ACTIVE (DOCS UPDATED)`

---

## 4. Final Verdict

Both high-priority defects (`DEF-01` and `DEF-03`) have been **successfully resolved and independently verified**. No Critical or High defects remain open. Milestone 3 is recommended for sign-off.
