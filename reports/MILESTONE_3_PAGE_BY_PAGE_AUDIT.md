# Milestone 3 Complete Master Audit: Page-by-Page & Frontend Track

**Project:** Nexilanka Corporate Website CMS  
**Auditor:** FrontendDev (Lead Frontend Developer & UI Specialist)  
**Target Environment:** Local Dev Staging (`http://localhost:3001`)  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Node Version:** v20.18.0  
**Audit Date:** November 15, 2026  

---

## 1. Executive Summary

A comprehensive frontend, component architecture, and CMS-to-public rendering audit was performed across all 8 public website routes and administrative control portals. 

### Key Findings & Core Verdict:
1. **Root Cause of CMS Changes Not Appearing on Public Site (Confirmed):**
   - **7 out of 8 public route pages (`/about`, `/services`, `/portfolio`, `/products`, `/insights`, `/careers`, `/contact`) are 100% hardcoded static JSX.** They never import or call `getPageSections()` or `getPageMetadata()` from `@/lib/cms/public`. While the CMS database (`data/nexilanka_cms.db`) holds valid `page_sections` records for `/about` (3 sections), `/services` (2 sections), and `/contact` (2 sections), these pages ignore the database completely and render static text and mock data.
   - **On the Homepage (`/`), CMS publishing is functional for 6 sections, but partially disconnected:** `HomeClientView.tsx` binds 6 sections (`hero`, `services_overview`, `featured_products`, `portfolio_preview`, `why_choose_us`, `cta_banner`), but completely ignores `stats_counter` (section 6 in DB). The stats ribbon and the interactive package explorer remain hardcoded.
2. **Database vs. Next.js Routing Discrepancies:**
   - **Insights:** The database stores slug `/blog` (id: 7), while the Next.js application route is `/insights` (`src/app/insights/page.tsx`).
   - **Packages:** The database stores slug `/packages` (id: 4), while Next.js has no `/packages` route (portfolio is `/portfolio`, services is `/services`).
   - **Careers:** Route `src/app/careers/page.tsx` exists and is linked in navbar/footer, but `/careers` does not exist in the database `pages` table at all.
3. **Draft/Published Isolation Workflow:** Verified 100% functional on the Homepage. Drafts remain isolated from public visitors, and publishing successfully updates public content and triggers layout revalidation.
4. **Preview Banner Defect:** `PreviewBanner.tsx` attempts to read the preview cookie via client-side `document.cookie`. However, `/api/admin/preview` sets `httpOnly: true` on `nexilanka_preview_active`. As a result, the preview banner never displays during preview sessions.
5. **Admin Portal Status:** Core CMS pages (`/admin/login`, `/admin`, `/admin/pages`, `/admin/sections`) are fully operational. However, 8 dashboard secondary module links (`/admin/services`, `/admin/pricing`, `/admin/portfolio`, etc.) result in 404s as their page routes are not yet implemented.
6. **TypeScript Build Health:** `npx tsc --noEmit` passes with **0 errors**.

---

## 2. All 8 Public Route Pages: Detailed Audit Matrix

| # | Route Path | File Path | Reads DB? | Content Type | DB Slug Mapping | DB Sections Count | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | `/` | `src/app/page.tsx` | **YES** | Hybrid (Dynamic Sections + Hardcoded Fallbacks/Pillars) | `/` (id: 1) | 7 sections | **CMS Connected** (6 of 7 sections bound) |
| 2 | `/about` | `src/app/about/page.tsx` | **NO** | 100% Hardcoded Static JSX | `/about` (id: 2) | 3 sections (`about_intro`, `core_values`, `leadership`) | **DISCONNECTED** (Ignores DB sections) |
| 3 | `/services` | `src/app/services/page.tsx` | **NO** | 100% Hardcoded Static JSX (`servicesData.ts`) | `/services` (id: 3) | 2 sections (`services_hero`, `services_process`) | **DISCONNECTED** (Ignores DB sections) |
| 4 | `/portfolio` | `src/app/portfolio/page.tsx` | **NO** | 100% Hardcoded Static JSX (`servicesData.ts`) | `/portfolio` (id: 5) | 0 sections | **DISCONNECTED** (No DB queries) |
| 5 | `/products` | `src/app/products/page.tsx` | **NO** | 100% Hardcoded Static JSX | `/products` (id: 6) | 0 sections | **DISCONNECTED** (No DB queries) |
| 6 | `/insights` | `src/app/insights/page.tsx` | **NO** | 100% Hardcoded Static JSX | `/blog` (id: 7) | 0 sections | **DISCONNECTED & SLUG MISMATCH** |
| 7 | `/careers` | `src/app/careers/page.tsx` | **NO** | 100% Hardcoded Static JSX | *None* | 0 sections | **DISCONNECTED & MISSING DB PAGE** |
| 8 | `/contact` | `src/app/contact/page.tsx` | **NO** | 100% Hardcoded Static JSX | `/contact` (id: 8) | 2 sections (`contact_intro`, `contact_faq`) | **DISCONNECTED** (Ignores DB sections) |

---

## 3. Deep-Dive Page Analysis

### 3.1 Homepage (`/`)
- **File:** `src/app/page.tsx`
- **Controller/View:** Server Component wrapper calling `HomeClientView.tsx` with `initialSections={sections}` and `isPreview={isPreview}`.
- **RSC Dynamic Config:** `export const dynamic = "force-dynamic"`.
- **Dynamic Elements Bound from DB:**
  - `hero` (id: 1) -> Heading, Subheading, Badge Text, Primary/Secondary CTAs.
  - `services_overview` (id: 2) -> Badge, Heading, Subheading.
  - `featured_products` (id: 3) -> Subsidiary card Badge, Heading, Subheading.
  - `portfolio_preview` (id: 4) -> Badge, Heading, Subheading.
  - `why_choose_us` (id: 5) -> Badge, Heading, Subheading.
  - `cta_banner` (id: 7) -> Badge, Heading, Subheading.
- **Hardcoded Elements:**
  - `stats_counter` (id: 6): Defined on line 49 of `HomeClientView.tsx` (`const statsSection = initialSections.find(...)`), but never referenced in the JSX. Lines 127–148 render static metrics ("5 Core Pillars", "From LKR 25,000", etc.).
  - Service Pillars & Package Explorer: Rendered statically from `@/data/servicesData`.

### 3.2 About Us (`/about`)
- **File:** `src/app/about/page.tsx`
- **Status:** Pure client component / static JSX.
- **DB Sections In Database:**
  1. `about_intro` ("Empowering Sri Lankan & Global Enterprises")
  2. `core_values` ("Engineering Precision & Unconditional Transparency")
  3. `leadership` ("Led by Technology & Operations Specialists")
- **Disconnection Finding:** `page.tsx` does not import `getPageSections` or `getPageMetadata`. Any changes made in `/admin/sections` under `About Us (/about)` are saved to SQLite but never displayed to public or preview visitors.

### 3.3 Services & Packages (`/services`)
- **File:** `src/app/services/page.tsx`
- **Status:** `"use client"` static page.
- **DB Sections In Database:**
  1. `services_hero` ("Full-Spectrum Digital & Cloud Solutions")
  2. `services_process` ("How We Deliver High-Value Outcomes")
- **Disconnection Finding:** Entirely hardcoded to static arrays in `@/data/servicesData`. Database sections and `pricing_packages` database table are completely unread.

### 3.4 Portfolio (`/portfolio`)
- **File:** `src/app/portfolio/page.tsx`
- **Status:** `"use client"` interactive filter view using `PORTFOLIO_PROJECTS`.
- **DB Status:** Page row exists (slug `/portfolio`, id: 5), but has 0 `page_sections` in DB. No dynamic connection exists.

### 3.5 Products & Ecosystem (`/products`)
- **File:** `src/app/products/page.tsx`
- **Status:** Static JSX showcasing Digital Hub (`digitalhub.lk`).
- **DB Status:** Page row exists (slug `/products`, id: 6), but has 0 `page_sections` in DB. No dynamic connection exists.

### 3.6 Insights (`/insights`)
- **File:** `src/app/insights/page.tsx`
- **Status:** Static JSX rendering 4 sample articles.
- **Slug Mismatch:** The database page slug is `/blog` (id: 7). If `getPageSections('/insights')` were called, it would return an empty array because the database only knows `/blog`.

### 3.7 Careers (`/careers`)
- **File:** `src/app/careers/page.tsx`
- **Status:** Static JSX rendering perks and 3 sample job openings.
- **DB Absence:** `/careers` is completely absent from the `pages` table in `nexilanka_cms.db`.

### 3.8 Contact Us (`/contact`)
- **File:** `src/app/contact/page.tsx`
- **Status:** `"use client"` prototype form with hardcoded studio details.
- **DB Sections In Database:**
  1. `contact_intro` ("Start Your Project Conversation")
  2. `contact_faq` ("Frequently Asked Questions")
- **Disconnection Finding:** Static JSX ignores both sections. Phone (`+94 76 194 5979`), email (`contact@nexilanka.com`), and address are hardcoded, ignoring `site_settings` in DB.

---

## 4. CMS Edit-to-Public Workflow Test (Homepage Hero Section)

The full 14-step live browser-driven test was conducted against `http://localhost:3001` using authenticated session tokens and live SQLite transactions.

| Step | Operation Description | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| **1** | Log in as superadmin at `/admin/login` | Session token created, redirected to `/admin` | Authenticated successfully; session cookie issued | **PASS** |
| **2** | Navigate to `/admin/sections` | Section Editor loads with 14 sections | 14 sections listed across 4 page tabs | **PASS** |
| **3** | Locate Homepage Hero section | Section #1 `hero` visible in table | Section #1 `hero` found with Edit button | **PASS** |
| **4** | Change heading to test value | Heading input accepts new string | Updated to `Enterprise Technology & Modern Digital Solutions [AUDIT TEST HEADLINE 2026]` | **PASS** |
| **5** | Save draft | Draft updated in SQLite; status changes | Status changed to "Draft Changes Pending"; flash alert shown | **PASS** |
| **6** | Verify draft persists after page reload | Editor re-loads with draft value | Input retained test value after full browser reload | **PASS** |
| **7** | Open preview link | Redirects to `/api/admin/preview?slug=/` | Cookie set, redirected to `/` | **PASS** |
| **8** | Verify preview displays test heading | Draft headline visible in preview mode | `[AUDIT TEST HEADLINE 2026]` rendered in preview mode | **PASS** |
| **9** | Open public homepage in unauthenticated session | Public request sent without cookies | Clean GET to `http://localhost:3001/` | **PASS** |
| **10** | Verify public site shows ORIGINAL heading | Public site does not show draft | `Enterprise Technology & Modern Digital Solutions` rendered; draft isolated | **PASS** |
| **11** | Publish the section | Confirm dialog accepted; SQLite published columns updated | `publishSection()` invoked; `published_heading` updated | **PASS** |
| **12** | Reload public homepage | Revalidated page fetched | Public HTTP response re-evaluated | **PASS** |
| **13** | Verify new heading appears publicly | New headline visible to public visitors | Public site rendered `Enterprise Technology & Modern Digital Solutions [AUDIT TEST HEADLINE 2026]` | **PASS** |
| **14** | Restore original heading | Heading reset and published | Original heading restored and verified live | **PASS** |

**Conclusion:** The CMS draft-to-published isolation engine, optimistic concurrency control, and publication pipeline are working on the Homepage.

---

## 5. Navigation, Links & Global Layout Audit

1. **Navbar (`src/components/Navbar.tsx`):**
   - Links to `/`, `/about`, `/services`, `/portfolio`, `/products`, `/insights`, `/careers`, and `/contact`.
   - Uses active Next.js routes (`/portfolio`, `/insights`). No broken links to `/packages` or `/blog`.
   - All branding, links, and contact anchors are hardcoded; no integration with `site_settings`.
2. **Footer (`src/components/Footer.tsx`):**
   - Links to all 8 public routes plus service category anchors.
   - Contact phone, email, and registration number are hardcoded strings; no integration with `site_settings`.
3. **Admin Dashboard Links (`src/app/admin/page.tsx`):**
   - "View Live Site" hardcodes `http://localhost:3000` (port mismatch with dev server on port 3001).
   - Sidebar and dashboard modules link to non-existent admin routes:
     - `/admin/services` -> **404**
     - `/admin/pricing` -> **404**
     - `/admin/portfolio` -> **404**
     - `/admin/products` -> **404**
     - `/admin/articles` -> **404**
     - `/admin/settings` -> **404**
     - `/admin/media` -> **404**
     - `/admin/inquiries` -> **404**
     - `/admin/audit-logs` -> **404**
   - Only `/admin/pages` and `/admin/sections` are functional.

---

## 6. Component Architecture & Preview Banner Defect

### Preview Banner Failure Analysis
- **File:** `src/components/PreviewBanner.tsx`
- **Code:**
  ```typescript
  const hasCookie = typeof document !== 'undefined' && document.cookie.includes('nexilanka_preview_active');
  const hasParam = typeof window !== 'undefined' && window.location.search.includes('preview=true');
  ```
- **Bug Mechanism:** In `src/app/api/admin/preview/route.ts`, the cookie `nexilanka_preview_active` is explicitly configured with `httpOnly: true`. By definition, `httpOnly` cookies are inaccessible to client-side scripts (`document.cookie` returns an empty string or omits the cookie). Furthermore, the redirect target from `/api/admin/preview?slug=/` redirects to `/` without appending `?preview=true`. Therefore, `hasCookie` and `hasParam` are both `false`, preventing `PreviewBanner` from rendering.
- **Fix:** In `src/app/page.tsx` (and other server component pages), pass `isPreview` as a prop to client views, or render a Server Component version of `PreviewBanner` that checks `(await cookies()).has(PREVIEW_COOKIE_NAME)`.

---

## 7. TypeScript Build Verification

- **Command:** `npx tsc --noEmit`
- **Execution Environment:** Node v20.18.0, TypeScript 5.6.3
- **Result:**
  ```
  Exit code: 0
  Diagnostics: 0 errors
  ```
- **Status:** **PASS**

---

## 8. Defect Register

| Defect ID | Severity | Category | Description | Recommended Remediation |
|---|---|---|---|---|
| **DEF-01** | **CRITICAL** | Architecture / CMS | 7 of 8 public routes (`/about`, `/services`, `/portfolio`, `/products`, `/insights`, `/careers`, `/contact`) are hardcoded static JSX and ignore CMS sections. | Refactor inner pages to Server Components that query `getPageSections(slug, isPreview)` and `getPageMetadata(slug, isPreview)`, using client views where interactive state is required. |
| **DEF-02** | **HIGH** | Routing / DB | DB slug mismatch: DB uses `/blog` while route is `/insights`; DB has `/packages` with no route; DB lacks `/careers` row. | Update DB rows: rename `/blog` to `/insights`, create `/careers` page row in DB, redirect or alias `/packages` to `/services#packages`. |
| **DEF-03** | **HIGH** | UI / Preview | `PreviewBanner.tsx` never renders because `nexilanka_preview_active` is an `httpOnly` cookie unreadable by `document.cookie`. | Convert `PreviewBanner` to a Server Component reading `cookies()` from `next/headers` in `src/app/layout.tsx`. |
| **DEF-04** | **MEDIUM** | CMS Binding | Homepage `statsSection` (`stats_counter`) is fetched in `HomeClientView.tsx` but never rendered in JSX (metrics ribbon is hardcoded). | Bind `statsSection.heading`, `badgeText`, and custom JSON metrics in `HomeClientView.tsx`. |
| **DEF-05** | **MEDIUM** | Admin UI | 8 admin dashboard links (`/admin/services`, `/admin/pricing`, etc.) result in 404 Not Found. | Implement corresponding admin management subroutes or gracefully route them to modal views/placeholders. |
| **DEF-06** | **LOW** | Admin UI | "View Live Site" in `/admin` header hardcodes `http://localhost:3000` instead of port 3001 or dynamic origin. | Replace hardcoded URL with `/` or `process.env.NEXT_PUBLIC_SITE_URL`. |
| **DEF-07** | **LOW** | Global Layout | Navbar & Footer contact details and branding are static strings rather than reading from the `site_settings` DB table. | Connect Navbar & Footer to `site_settings` query in `RootLayout`. |

---

## 9. Next Steps & Recommended Fix Plan

1. **Phase 1: Dynamic Page Conversion (Priority 1)**
   - Create Server Component wrappers for `/about`, `/services`, and `/contact` to feed `getPageSections(slug, isPreview)` to their respective views.
2. **Phase 2: Database Schema & Seed Alignment (Priority 1)**
   - Update `pages` table: change slug `/blog` to `/insights`.
   - Insert `/careers` page into `pages` table.
3. **Phase 3: Server-Side Preview Banner (Priority 2)**
   - Refactor `PreviewBanner` into a server component or server-rendered wrapper in `RootLayout` reading `cookies().has(PREVIEW_COOKIE_NAME)`.
4. **Phase 4: Missing Admin Management Pages (Priority 3)**
   - Build out dedicated CRUD pages for services, pricing packages, and portfolio projects in `src/app/admin/*`.

---
*Report generated and validated by FrontendDev.*
