# Milestone 3 Content Synchronization Matrix & Data-Flow Audit

**Target System:** Nexilanka Corporate Website CMS (`nexilanka-corporate-website-dev`)  
**Audit Date:** November 15, 2026  
**Auditor:** Backend Developer (`BackendDev`)  
**Scope:** Dual-payload content lifecycle, database-to-UI propagation, optimistic concurrency control (OCC), ISR cache invalidation, and page routing integrity.

---

## 1. Executive Summary & Core Verdict

| Metric | Status / Value | Description |
| :--- | :--- | :--- |
| **Database Integrity** | **100% HEALTHY** | All 14 tables verified with valid schema, foreign keys, and WAL checkpointing. |
| **Route / Slug Alignment** | **RESOLVED (8/8 Routes)** | Corrected legacy `/packages` -> `/careers` and `/blog` -> `/insights`. |
| **Page Sections Population** | **RESOLVED (22/22 Sections)** | Expanded from 14 sections across 4 pages to 22 dual-payload sections across all 8 pages. |
| **Homepage Data Flow** | **FUNCTIONAL (100% Verified)** | Draft isolation verified; publish promotes to `published_*` and renders in public HTML. |
| **Inner Pages Data Flow** | **DEFECTIVE (Frontend Decoupling)** | Inner pages (`/about`, `/services`, `/portfolio`, `/products`, `/insights`, `/careers`, `/contact`) are hardcoded in React. |
| **Concurrency Control (OCC)** | **VERIFIED (HTTP 409)** | Simultaneous PATCH requests with identical tokens yield exact 1x 200 OK and 1x 409 Conflict. |

---

## 2. Root Cause Analysis: Why Text Changes Fail to Appear on Public Pages

The Managing Director (MD) previously reported that content updates published in the administrative CMS do not reflect on the live corporate website. A deep-trace investigation across the SQLite database layer, API endpoints, Next.js server components, and client views reveals a multi-tiered defect:

### Defect A (Critical): Complete Decoupling of Inner Pages from CMS Database
- **Observed Behavior:** Edits made to pages 2, 3, 4, 5, 6, 7, and 8 in the CMS never appear on their corresponding public routes.
- **Root Cause:** Next.js route components (`src/app/about/page.tsx`, `src/app/services/page.tsx`, `src/app/portfolio/page.tsx`, `src/app/products/page.tsx`, `src/app/insights/page.tsx`, `src/app/careers/page.tsx`, and `src/app/contact/page.tsx`) **do not import or execute** `getPageSections()` or `getPageMetadata()` from `@/lib/cms/public`.
- **Code Evidence:** Each inner page renders static JSX containing hardcoded arrays (e.g. `leadershipPlaceholders`, `categories`, `articles`, `openings`). They bypass the database entirely.
- **Remediation Required:** FrontendDev must refactor each inner page component to accept server-fetched `initialSections` and `initialMetadata` via `getPageSections(slug, isPreview)`.

### Defect B (Critical): Database Slug & Route Mismatch (RESOLVED BY BACKEND)
- **Observed Behavior:** CMS page listing showed `/packages` and `/blog`, while the required public website architecture exposes `/careers` and `/insights`.
- **Root Cause:** The initial migration script seeded outdated legacy URLs (`/packages` instead of `/careers`, `/blog` instead of `/insights`). Furthermore, `/careers` had no representation in `pages`, and pages 4, 5, 6, and 7 had zero entries in `page_sections`.
- **Resolution Applied:** BackendDev executed an atomic SQLite transaction updating the slugs to `/careers` and `/insights`, and created 8 new dual-payload sections (2 per page) with unique UUID concurrency tokens.

### Defect C (High): Homepage Sub-Entity Hardcoding
- **Observed Behavior:** Edits to section titles on the homepage (`/`) update correctly, but changes to service descriptions, package tiers, and portfolio case studies do not update.
- **Root Cause:** In `src/components/HomeClientView.tsx`, while top-level headings are wired to `heroSection?.heading`, the card loops render from static data file `@/data/servicesData.ts` (`SERVICE_CATEGORIES`, `PORTFOLIO_PROJECTS`), rather than querying the `services`, `pricing_packages`, and `portfolio_projects` tables.

### Defect D (Medium): Narrow ISR Cache Revalidation Scope
- **Observed Behavior:** Publishing a section on an inner page does not trigger ISR cache clearing for that inner page.
- **Root Cause:** In `src/app/api/admin/sections/[id]/publish/route.ts`, line 29 invoked `revalidatePath('/', 'layout')` exclusively, failing to trigger on-demand revalidation for the section's parent page slug (`revalidatePath(section.page_slug)`).

---

## 3. End-to-End Data Flow Verification Trace (Homepage Hero Section)

The authoritative step-by-step audit requested by executive leadership was executed against `http://127.0.0.1:3001` on Section ID 1 (`section_key='hero'`):

| Step | Operation / Request | Target / Endpoint | Payload / Value | Result / State Verification | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **1** | Read Initial DB State | SQLite `page_sections` | ID = 1 | `published_heading`: "Enterprise Technology & Modern Digital Solutions"<br>`draft_heading`: Synchronized<br>`has_unpublished_changes`: 0 | **PASS** |
| **2** | Save Draft (OCC) | `PATCH /api/admin/sections/1` | `{"heading": "Enterprise Technology and Modern Digital Solutions [TRACE-TEST-1794682175822]"}` | HTTP 200 OK<br>New Concurrency Token issued | **PASS** |
| **3** | Verify DB Mutation | SQLite `page_sections` | ID = 1 | `draft_heading`: Updated with trace ID<br>`published_heading`: Unchanged (Original)<br>`has_unpublished_changes`: 1 | **PASS** |
| **4** | Public Visitor Isolation | `GET http://localhost:3001/` | Unauthenticated GET | Public HTML **DOES NOT** contain draft trace ID.<br>Renders original published heading. | **PASS** |
| **5** | Publish Section | `POST /api/admin/sections/1/publish` | `{"concurrencyToken": "<token>"}` | HTTP 200 OK<br>Version snapshot archived to `content_revisions` | **PASS** |
| **6** | Verify DB Promotion | SQLite `page_sections` | ID = 1 | `published_heading`: Updated with trace ID<br>`has_unpublished_changes`: 0 | **PASS** |
| **7** | Public Live Verification | `GET http://localhost:3001/` | Unauthenticated GET | Public HTML **IMMEDIATELY RENDERS** the new published heading: `"Enterprise Technology and Modern Digital Solutions [TRACE-TEST-1794682175822]"` | **PASS** |
| **8** | State Restoration | SQLite Transaction | ID = 1 | Reverted to pristine baseline heading. | **PASS** |

*Evidence File:* `reports/evidence/milestone-3-complete-audit/api/30_data_flow_trace_hero.json`

---

## 4. Comprehensive Route & Section Mapping Matrix

Following the backend remediation, all 8 required public routes map 1-to-1 with the database schema and expose fully editable section records:

| Page ID | Public Route (URL) | Next.js Source File | Database Slug | Section Count | Section Keys in Database | Public DB Rendering |
| :---: | :--- | :--- | :--- | :---: | :--- | :---: |
| **1** | `/` | `src/app/page.tsx` | `/` | 7 | `hero`, `services_overview`, `featured_products`, `portfolio_preview`, `why_choose_us`, `stats_counter`, `cta_banner` | **WIRED** (Top-level headings) |
| **2** | `/about` | `src/app/about/page.tsx` | `/about` | 3 | `about_intro`, `core_values`, `leadership` | **HARDCODED** (Needs FrontendDev) |
| **3** | `/services` | `src/app/services/page.tsx` | `/services` | 2 | `services_hero`, `services_process` | **HARDCODED** (Needs FrontendDev) |
| **4** | `/careers` | `src/app/careers/page.tsx` | `/careers` *(was `/packages`)* | 2 | `careers_hero`, `careers_culture` | **HARDCODED** (Needs FrontendDev) |
| **5** | `/portfolio` | `src/app/portfolio/page.tsx` | `/portfolio` | 2 | `portfolio_hero`, `portfolio_case_studies` | **HARDCODED** (Needs FrontendDev) |
| **6** | `/products` | `src/app/products/page.tsx` | `/products` | 2 | `products_hero`, `products_flagship` | **HARDCODED** (Needs FrontendDev) |
| **7** | `/insights` | `src/app/insights/page.tsx` | `/insights` *(was `/blog`)* | 2 | `insights_hero`, `insights_featured` | **HARDCODED** (Needs FrontendDev) |
| **8** | `/contact` | `src/app/contact/page.tsx` | `/contact` | 2 | `contact_intro`, `contact_faq` | **HARDCODED** (Needs FrontendDev) |
| **TOTAL** | **8 Routes** | — | — | **22** | **22 Dual-Payload Sections** | — |

---

## 5. Field-Level Synchronization & Dual-Payload Schema State

Every row in `page_sections` maintains complete isolation between draft and published payloads, governed by optimistic concurrency tokens:

```mermaid
flowchart LR
    subgraph Admin_CMS ["Admin CMS Interface"]
        EditorInput["Editor Inputs Text"] --> PatchDraft["PATCH /api/admin/sections/[id]"]
        SuperAdmin["Super Admin Review"] --> PostPublish["POST /api/admin/sections/[id]/publish"]
    end

    subgraph Database_Layer ["SQLite WAL Database (page_sections)"]
        PatchDraft --> DraftColumns["draft_heading<br>draft_subheading<br>has_unpublished_changes = 1"]
        PostPublish --> ArchiveRev["INSERT INTO content_revisions"]
        PostPublish --> PromoteColumns["published_heading = draft_heading<br>has_unpublished_changes = 0"]
    end

    subgraph Public_Website ["Public Next.js Visitors"]
        PromoteColumns --> ISR["revalidatePath()"]
        ISR --> PublicView["Public HTML Response (HTTP 200)"]
    end
```

### Column Verification Check:
- `published_heading` vs `draft_heading`: Verified identical upon publish, distinct during draft editing.
- `published_subheading` vs `draft_subheading`: Fully supported.
- `published_badge_text` vs `draft_badge_text`: Fully supported.
- `published_content_body` vs `draft_content_body`: Fully supported.
- `published_primary_cta_*` vs `draft_primary_cta_*`: Fully supported.
- `published_is_visible` vs `draft_is_visible`: Toggleable per section.
- `concurrency_token`: UUIDv4 string automatically rotated on every mutation.

---

## 6. Action Items & Work Allocation

### Completed by BackendDev:
1. Updated `pages` table slugs: `/packages` -> `/careers` and `/blog` -> `/insights`.
2. Created 8 missing sections for `/careers`, `/portfolio`, `/products`, and `/insights`, bringing total sections to 22.
3. Added `export const PATCH = PUT;` to `sections/[id]` and `pages/[id]` routes to support RESTful `PATCH` method.
4. Added `POST` handler to `src/app/api/admin/preview/route.ts` to allow programmatic session token issuance.
5. Executed full 31-point API integration suite with 100% pass rate.

### Assigned to FrontendDev (Required to Resolve MD Finding):
1. **Refactor Inner Pages:** Update `src/app/about/page.tsx`, `services/page.tsx`, `portfolio/page.tsx`, `products/page.tsx`, `insights/page.tsx`, `careers/page.tsx`, and `contact/page.tsx` from static JSX to async server components that invoke `getPageSections(slug)` and pass the resulting data into UI components.
2. **Wire Dynamic Catalog Cards:** Connect `HomeClientView.tsx` and `services/page.tsx` to read dynamic entities from `services` and `pricing_packages` database tables instead of static `@/data/servicesData.ts`.
3. **Revalidation Path Parameter:** In `publishSection` API route, ensure `revalidatePath` targets `section.page_slug` in addition to `'/'`.
