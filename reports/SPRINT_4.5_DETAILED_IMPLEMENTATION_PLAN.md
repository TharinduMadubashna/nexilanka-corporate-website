# NEXILANKA INTERNATIONAL (PVT) LTD
## MILESTONE 4 — SPRINT 4.5 DETAILED TASK-BY-TASK IMPLEMENTATION PLAN
### Global Site Settings CMS, Security Audit Trail, Dynamic Layout Bindings, Defensive Hardening & Master Regression Suite

**Document Identifier:** `NX-PLAN-S4.5-REVISED-2026-11`  
**Governance Authority:** Executive Office — Nexilanka International (Pvt) Ltd  
**Lead Coordinator:** CEO (Chief Executive AI Officer & Enterprise Coordinator)  
**Assigned Workforce:** `BackendDev` (Tech Lead), `FrontendDev` (UI/UX Engineering), `QAEngineer` (Independent Quality Gate)  
**Target Environment:** `http://localhost:3001` (Development Port, Next.js 16, Node.js 20.18.0)  
**Baseline Environment:** `http://localhost:3000` (Production Staging Baseline — STRICTLY UNTOUCHED)  
**Database:** `data/nexilanka_cms.db` (SQLite WAL Mode, 14 Unified Tables)  
**Date of Issue:** November 18, 2026  
**Status:** **PENDING MANAGING DIRECTOR APPROVAL — IMPLEMENTATION ON STRICT HOLD**

---

## 1. Executive Directive & Mandatory Compliance Baseline

In accordance with explicit instructions from the Managing Director, this revised document provides the exhaustive, task-by-task engineering and QA specification for **Sprint 4.5** (the capstone sprint of Milestone 4).

### 1.1 Mandatory Executive Conditions
1. **WhatsApp Floating Widget Disabled:** The widget must remain **strictly disabled** (`whatsapp_widget_active = "0"`) and completely unrendered on the public portal until the Managing Director explicitly provides the verified official corporate WhatsApp number.
2. **Zero Placeholder Contact Details Published:** Under no circumstances shall mock/placeholder phone numbers (e.g., `+94 76 194 5979`), placeholder emails (e.g., `contact@nexilanka.com`), or dummy addresses be displayed on public-facing layouts. If official values are pending, layouts must cleanly omit them or display an official contact consultation CTA without placeholder noise.
3. **Audit Log Protection & Immutability:** `/admin/audit` and `/api/admin/audit` must be strictly restricted to `super_admin` role only (HTTP 403 Forbidden for editor accounts). The audit log API must be **read-only** (GET only; POST/PUT/PATCH/DELETE rejected with HTTP 405). The underlying SQLite table `admin_audit_logs` must operate strictly as an append-only ledger.
4. **Draft/Published State Isolation:** Site Settings and global SEO configurations must uphold the identical dual-payload isolation proven in Sprints 4.1–4.4. Changes to drafts must never leak to public endpoints or public pages until published via an audited transaction. A draft discard operation must cleanly restore the published baseline.
5. **Defect Remediation via QA Gate:** All targeted defects (`DEF-002`, `DEF-04`, `DEF-06`, `DEF-07`) will be resolved strictly through the lifecycle: Developer Implementation $\rightarrow$ Independent QA Retest $\rightarrow$ Empirical Evidence $\rightarrow$ Defect Closure.
6. **100% Regression Preservation:** All existing features across Sprints 4.1–4.4 (Services, Pricing, Projects, Products, Articles, Media Library, Contact Inquiries) must maintain 100% passing test status across all 14 database tables.
7. **Environment Isolation:** Port 3000 staging baseline and its database remain 100% isolated and untouched.

---

## 2. Sprint 4.5 Task Matrix Overview

Sprint 4.5 is partitioned into **16 granular, interconnected tasks** across 6 Work Packages:

| Task ID | Work Package | Title & Subsystem | Lead Developer | Independent QA | Pre-requisites |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`TASK-4.5-01`** | **PKG-4.5-01** | Site Settings Data Access Layer & REST API Engine | `BackendDev` | `QAEngineer` | None |
| **`TASK-4.5-02`** | **PKG-4.5-01** | Site Settings & Global SEO Admin Interface (`/admin/settings`) | `FrontendDev` | `QAEngineer` | `TASK-4.5-01` |
| **`TASK-4.5-03`** | **PKG-4.5-02** | WhatsApp Floating Contact Widget (Disabled Baseline) | `FrontendDev` | `QAEngineer` | `TASK-4.5-01` |
| **`TASK-4.5-04`** | **PKG-4.5-02** | Dynamic Public Layout & Placeholder Elimination (`Footer.tsx`, `Navbar.tsx`) (DEF-07) | `FrontendDev` | `QAEngineer` | `TASK-4.5-01` |
| **`TASK-4.5-05`** | **PKG-4.5-03** | Stats Counter JSON Schema Validator & Content Body Parser (DEF-04) | `BackendDev` | `QAEngineer` | None |
| **`TASK-4.5-06`** | **PKG-4.5-03** | Dynamic Stats Ribbon UI & Section Form Integration (DEF-04) | `FrontendDev` | `QAEngineer` | `TASK-4.5-05` |
| **`TASK-4.5-07`** | **PKG-4.5-04** | Audit Log Query Service & Restricted REST API (`/api/admin/audit`) | `BackendDev` | `QAEngineer` | None |
| **`TASK-4.5-08`** | **PKG-4.5-04** | Security Audit Trail Admin Interface (`/admin/audit`) | `FrontendDev` | `QAEngineer` | `TASK-4.5-07` |
| **`TASK-4.5-09`** | **PKG-4.5-05** | Rate Limiter 10th Attempt Lockout Alignment (DEF-002) | `BackendDev` | `QAEngineer` | None |
| **`TASK-4.5-10`** | **PKG-4.5-05** | Admin Dashboard Dynamic Navigation Polish (DEF-06) | `FrontendDev` | `QAEngineer` | None |
| **`TASK-4.5-11`** | **PKG-4.5-06** | Independent QA: Site Settings Dual-State & Revisions Audit | `BackendDev` | `QAEngineer` | `TASK-4.5-01`, `02` |
| **`TASK-4.5-12`** | **PKG-4.5-06** | Independent QA: WhatsApp Inactive Guard & Layout Sanitization | `FrontendDev` | `QAEngineer` | `TASK-4.5-03`, `04` |
| **`TASK-4.5-13`** | **PKG-4.5-06** | Independent QA: Homepage Stats Dynamic Ribbon Verification | `FrontendDev` | `QAEngineer` | `TASK-4.5-05`, `06` |
| **`TASK-4.5-14`** | **PKG-4.5-06** | Independent QA: Audit Log Super-Admin RBAC & Immutability | `BackendDev` | `QAEngineer` | `TASK-4.5-07`, `08` |
| **`TASK-4.5-15`** | **PKG-4.5-06** | Independent QA: DEF-002 Lockout & DEF-06 Dynamic Links | `BackendDev` | `QAEngineer` | `TASK-4.5-09`, `10` |
| **`TASK-4.5-16`** | **PKG-4.5-06** | Master 14-Table Regression Suite & Pre-Production Build | `BackendDev` | `QAEngineer` | All Tasks |

---

## 3. Detailed Task Specifications (Granular Breakdown)

```mermaid
flowchart TD
    subgraph PKG_01["PKG-4.5-01: Site Settings & SEO"]
        T01["TASK-4.5-01: Settings API & Service"] --> T02["TASK-4.5-02: /admin/settings UI"]
    end

    subgraph PKG_02["PKG-4.5-02: Layout & WhatsApp"]
        T01 --> T03["TASK-4.5-03: WhatsApp Widget (Disabled)"]
        T01 --> T04["TASK-4.5-04: Footer/Navbar Sanitization (DEF-07)"]
    end

    subgraph PKG_03["PKG-4.5-03: Homepage Stats"]
        T05["TASK-4.5-05: Stats Schema Validator"] --> T06["TASK-4.5-06: Stats Dynamic Ribbon (DEF-04)"]
    end

    subgraph PKG_04["PKG-4.5-04: Security Audit"]
        T07["TASK-4.5-07: Audit REST API (SuperAdmin Only)"] --> T08["TASK-4.5-08: /admin/audit UI"]
    end

    subgraph PKG_05["PKG-4.5-05: Defensive Hardening"]
        T09["TASK-4.5-09: Rate Limiter 10th Attempt (DEF-002)"]
        T10["TASK-4.5-10: Dashboard Dynamic Links (DEF-06)"]
    end

    subgraph PKG_06["PKG-4.5-06: Independent QA & Build"]
        T02 --> T11["TASK-4.5-11: QA Settings & SEO"]
        T03 & T04 --> T12["TASK-4.5-12: QA WhatsApp & Layout"]
        T06 --> T13["TASK-4.5-13: QA Homepage Stats"]
        T08 --> T14["TASK-4.5-14: QA Audit Security"]
        T09 & T10 --> T15["TASK-4.5-15: QA DEF-002 & DEF-06"]
        T11 & T12 & T13 & T14 & T15 --> T16["TASK-4.5-16: Master 14-Table Regression & Build"]
    end
```

---

### Work Package 1: Site Settings & Global SEO CMS (`PKG-4.5-01`)

#### `TASK-4.5-01`: Site Settings Data Access Layer & REST API Engine
- **Primary Owner:** `BackendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/lib/cms/settings.ts` *(New module)*: Implements `getAllSettings()`, `getPublishedSettings()`, `updateDraftSettings()`, `publishSettings()`, and `discardDraftSettings()`.
  - `src/app/api/admin/settings/route.ts` *(New route)*: `GET` returns all 9 settings with draft and published values; `PATCH` updates draft values.
  - `src/app/api/admin/settings/publish/route.ts` *(New route)*: `POST` executes atomic transaction copying `draft_value` $\rightarrow$ `published_value`, resets `has_unpublished_changes = 0`, logs audit entry, and records revision snapshot.
  - `src/app/api/admin/settings/discard/route.ts` *(New route)*: `POST` copies `published_value` $\rightarrow$ `draft_value`, resets `has_unpublished_changes = 0`.
  - `src/app/api/public/settings/route.ts` *(New route)*: `GET` returns strictly published settings for client hydration.
- **Database Fields Affected:**
  - `site_settings`: `setting_key`, `published_value`, `draft_value`, `group_name`, `has_unpublished_changes`, `last_published_at`, `draft_updated_at`.
  - `content_revisions`: `entity_type = 'site_settings'`, `entity_id = 0`, `data_snapshot`, `reason = 'MANUAL_PUBLISH'`.
  - `admin_audit_logs`: `action_type = 'UPDATE_DRAFT' | 'PUBLISH' | 'DISCARD_DRAFT'`, `entity_type = 'site_settings'`.
- **Dependencies:** None.
- **Individual Acceptance Criteria:**
  1. `GET /api/admin/settings` requires authenticated admin session (HTTP 401 if missing/invalid).
  2. `PATCH /api/admin/settings` accepts a partial dictionary of key-value pairs, updates `draft_value`, and sets `has_unpublished_changes = 1`.
  3. `POST /api/admin/settings/publish` requires CSRF token, synchronizes draft to published in a WAL transaction, sets `has_unpublished_changes = 0`, and inserts revision snapshot.
  4. `POST /api/admin/settings/discard` resets `draft_value = published_value` and `has_unpublished_changes = 0`.
  5. `GET /api/public/settings` returns ONLY `published_value` mappings with no draft data leakage.
- **Independent QA Test Cases:**
  - `TC-SET-01`: Fetch admin settings and verify all 9 core keys returned.
  - `TC-SET-02`: Patch `site_tagline` draft value $\rightarrow$ verify `GET /api/public/settings` still serves old published tagline.
  - `TC-SET-03`: Call publish endpoint $\rightarrow$ verify public endpoint reflects new tagline; verify `content_revisions` record created.
  - `TC-SET-04`: Patch draft $\rightarrow$ call discard $\rightarrow$ verify draft restored to published state.

---

#### `TASK-4.5-02`: Site Settings & Global SEO Admin Interface (`/admin/settings`)
- **Primary Owner:** `FrontendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/app/admin/settings/page.tsx` *(New page)*
  - `src/components/AdminSidebar.tsx` *(Add Settings nav link)*
- **Database Fields Affected:** Visual interface for all rows in `site_settings`.
- **Dependencies:** `TASK-4.5-01`.
- **Individual Acceptance Criteria:**
  1. Tabbed navigation separating settings by `group_name`: **General**, **Contact & Headquarters**, **WhatsApp Integration**, **Subsidiaries & SEO**.
  2. Draft state tracking with prominent visual badge: *"Unpublished Changes Pending"* when `has_unpublished_changes === 1`.
  3. Action controls: **Save Draft** (saves form inputs without publishing), **Publish Changes** (triggers modal confirmation with diff preview), and **Discard Changes** (reverts form to published state).
  4. WhatsApp tab displays prominent warning badge: *"WhatsApp Widget Status: DISABLED (Awaiting Official Number)"*.
  5. Multi-viewport responsive compliance (horizontal overflow = 0px at 375px, 768px, 1280px).
- **Independent QA Test Cases:**
  - `TC-UI-SET-01`: Load `/admin/settings` on desktop (1280px), tablet (768px), and mobile (375px) without layout shift or clipping.
  - `TC-UI-SET-02`: Modify a setting field $\rightarrow$ click "Save Draft" $\rightarrow$ confirm amber indicator appears.
  - `TC-UI-SET-03`: Click "Publish" $\rightarrow$ confirm confirmation modal appears and succeeds.

---

### Work Package 2: Dynamic Public Layout & WhatsApp Widget (`PKG-4.5-02`)

#### `TASK-4.5-03`: WhatsApp Floating Contact Widget (Disabled Baseline)
- **Primary Owner:** `FrontendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/components/WhatsAppWidget.tsx` *(New client component)*
  - `src/app/layout.tsx` *(Mount widget)*
- **Database Fields Affected:**
  - `site_settings.whatsapp_widget_active`
  - `site_settings.whatsapp_number`
  - `site_settings.whatsapp_default_message`
- **Dependencies:** `TASK-4.5-01`.
- **Mandatory Executive Condition Enforcement:**
  - **Widget Must Default to INACTIVE:** The widget checks `published_value` of `whatsapp_widget_active === "1"`.
  - **Placeholder Guard:** If `whatsapp_number` is empty, contains `+94771234567` (demo placeholder), or contains any non-digit/mock format, the widget **MUST RETURN NULL** (completely absent from DOM).
- **Individual Acceptance Criteria:**
  1. When disabled (`whatsapp_widget_active === "0"`), the component renders zero HTML markup.
  2. When enabled with an official phone number, renders a floating circular button at bottom-right (`z-50`) with WhatsApp icon, hover tooltip, and target `_blank` link to `https://wa.me/<number>?text=<encoded_msg>`.
  3. Excluded entirely from `/admin/*` routes to avoid interfering with administrative tools.
  4. Responsive positioning: positioned safely above mobile navigation bars (`bottom-6 right-6`).
- **Independent QA Test Cases:**
  - `TC-WA-01`: Inspect DOM on homepage, about, and contact pages $\rightarrow$ verify widget element is completely absent (`null`).
  - `TC-WA-02`: Simulate `whatsapp_widget_active = "1"` but with placeholder number $\rightarrow$ verify widget remains suppressed by placeholder guard.

---

#### `TASK-4.5-04`: Dynamic Public Layout & Placeholder Elimination (DEF-07)
- **Primary Owner:** `FrontendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/components/Footer.tsx`
  - `src/components/Navbar.tsx`
  - `src/components/ContactClientView.tsx`
  - `src/app/contact/page.tsx`
- **Database Fields Affected:**
  - `site_settings`: `primary_email`, `hotline_phone`, `headquarters_address`, `digitalhub_url`, `site_name`.
- **Dependencies:** `TASK-4.5-01`.
- **Mandatory Executive Condition Enforcement:**
  - **PURGE ALL PLACEHOLDER PHONE/EMAIL STRINGS:** Remove hardcoded `+94 76 194 5979`, `contact@nexilanka.com`, `[DEMO PHONE]`, and `[DEMO EMAIL]`.
  - If official phone/email settings are unconfigured or pending, display:
    - Dedicated consultation action button: *"Schedule Enterprise Consultation"* linking to `/contact`.
    - Corporate headquarters address (if confirmed) or *"Colombo / Regional Offices — Contact by Inquiry"*.
- **Individual Acceptance Criteria:**
  1. `Footer.tsx` queries published `site_settings` dynamically.
  2. Hardcoded mock phone and email are 100% eliminated from client source code and rendered DOM.
  3. Digital Hub store links dynamically bind to `site_settings.digitalhub_url`.
  4. Zero horizontal overflow across 375px, 768px, and 1280px viewports.
- **Independent QA Test Cases:**
  - `TC-LAY-01`: Text search rendered HTML across `/`, `/services`, `/portfolio`, `/about`, and `/contact` $\rightarrow$ verify zero occurrences of `+94 76 194 5979` or `contact@nexilanka.com`.
  - `TC-LAY-02`: Verify footer contact section displays clean, professional fallback consultation links without mock badges.

---

### Work Package 3: Homepage Stats Counter Dynamic Binding (`PKG-4.5-03`)

#### `TASK-4.5-05`: Stats Counter JSON Schema Validator & Content Body Parser (DEF-04)
- **Primary Owner:** `BackendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/lib/cms/statsValidator.ts` *(New utility)*
  - `src/lib/cms/sections.ts`
- **Database Fields Affected:**
  - `page_sections.published_content_body` and `draft_content_body` for `id = 6` (`section_key = 'stats_counter'`).
- **Dependencies:** None.
- **Schema Specification:**
  ```json
  [
    {
      "id": "stat_1",
      "label": "Digital Disciplines",
      "value": "5 Core Pillars",
      "subtext": "Web, Marketing, Branding, Mail & Cloud",
      "colorTheme": "blue"
    },
    {
      "id": "stat_2",
      "label": "Web Packages",
      "value": "From LKR 25,000",
      "subtext": "Starter • Business • Pro Tier Offerings",
      "colorTheme": "orange"
    },
    {
      "id": "stat_3",
      "label": "Software Commerce",
      "value": "Digital Hub Ecosystem",
      "subtext": "Licensed Software Facilitation",
      "colorTheme": "blue"
    },
    {
      "id": "stat_4",
      "label": "Concept Portfolio",
      "value": "6 Concept Demos",
      "subtext": "Interactive Mockup Showcase",
      "colorTheme": "dark"
    }
  ]
  ```
- **Individual Acceptance Criteria:**
  1. Validates that payload is an array of exactly 1 to 4 metric items.
  2. Sanitizes input strings against XSS injection.
  3. `sections.ts` provides `parseStatsCounter()` returning validated array or structured fallback if empty.
- **Independent QA Test Cases:**
  - `TC-VAL-STAT-01`: Pass valid 4-item JSON $\rightarrow$ returns parsed array.
  - `TC-VAL-STAT-02`: Pass malformed JSON or array $>4$ items $\rightarrow$ returns structured validation error.

---

#### `TASK-4.5-06`: Dynamic Stats Ribbon UI & Section Form Integration (DEF-04)
- **Primary Owner:** `FrontendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/components/HomeClientView.tsx` *(Hero section stats ribbon)*
  - `src/app/admin/sections/page.tsx` *(Section modal editor for `stats_counter`)*
- **Database Fields Affected:**
  - `page_sections` (`id = 6`).
- **Dependencies:** `TASK-4.5-05`.
- **Individual Acceptance Criteria:**
  1. `HomeClientView.tsx` replaces lines 134–155 hardcoded stat cards with dynamic iteration over `statsSection.contentBody` (parsed JSON).
  2. `/admin/sections` provides specialized editing form for Section ID 6 with 4 modular cards (Label, Value, Subtext, Theme picker) instead of raw text area.
  3. Draft/published state isolation: editing metrics updates `draft_content_body`; homepage reflects changes ONLY after "Publish Section".
  4. Responsive grid: 2 columns on mobile (375px), 4 columns on desktop (1280px).
- **Independent QA Test Cases:**
  - `TC-UI-STAT-01`: Edit metric 2 value to `"From LKR 30,000"` in admin $\rightarrow$ check homepage $\rightarrow$ verify still displays `"From LKR 25,000"`.
  - `TC-UI-STAT-02`: Click "Publish Section" $\rightarrow$ reload homepage $\rightarrow$ verify `"From LKR 30,000"` renders.

---

### Work Package 4: Administrative Security Audit Trail Viewer (`PKG-4.5-04`)

#### `TASK-4.5-07`: Audit Log Query Service & Restricted REST API (`/api/admin/audit`)
- **Primary Owner:** `BackendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/app/api/admin/audit/route.ts` *(New API route)*
- **Database Fields Affected:**
  - Reads `admin_audit_logs` joined with `admin_users` (`username`, `role`).
- **Dependencies:** None.
- **Mandatory Executive Condition Enforcement:**
  - **SUPER ADMIN ONLY ACCESS:** Endpoint extracts session token. If `user.role !== 'super_admin'`, immediately returns **HTTP 403 Forbidden** (`{ "error": "Access Denied: Super Admin Clearance Required", "code": "FORBIDDEN" }`).
  - **STRICTLY READ-ONLY:** Exports ONLY `export async function GET()`. Requests using `POST`, `PUT`, `PATCH`, or `DELETE` are rejected with **HTTP 405 Method Not Allowed**.
  - **APPEND-ONLY DATABASE INTEGRITY:** Under no circumstances will a delete or update query be implemented for `admin_audit_logs`.
- **Individual Acceptance Criteria:**
  1. Supports pagination: `?page=1&limit=25` (max limit 100).
  2. Supports filters: `?actionType=LOGIN|PUBLISH|UPDATE_DRAFT`, `?entityType=...`, `?search=...`.
  3. Returns total record count, pagination metadata, and sorted logs (`ORDER BY id DESC`).
- **Independent QA Test Cases:**
  - `TC-AUD-SEC-01`: Query endpoint with Editor credentials (`editor_marketing`) $\rightarrow$ verify response is HTTP 403 Forbidden.
  - `TC-AUD-SEC-02`: Query endpoint with Super Admin credentials (`superadmin`) $\rightarrow$ verify response is HTTP 200 OK with paginated logs.
  - `TC-AUD-SEC-03`: Send `DELETE /api/admin/audit?id=1` $\rightarrow$ verify response is HTTP 405 Method Not Allowed.

---

#### `TASK-4.5-08`: Security Audit Trail Admin Interface (`/admin/audit`)
- **Primary Owner:** `FrontendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/app/admin/audit/page.tsx` *(New page)*
  - `src/components/AdminSidebar.tsx` *(Add Audit link with Shield icon)*
- **Database Fields Affected:** Displays `admin_audit_logs`.
- **Dependencies:** `TASK-4.5-07`.
- **Individual Acceptance Criteria:**
  1. Displays data table: Timestamp (Sri Lanka Local Time), Admin User, Action Type (color-coded badge: Emerald for `LOGIN`/`PUBLISH`, Amber for `UPDATE_DRAFT`, Blue for `ROLLBACK`), Entity Type, IP Address, and Details.
  2. Interactive inspection modal: Clicking a row opens modal displaying formatted JSON payload of `details`.
  3. Live search bar and action type filter dropdown.
  4. Role protection: If an editor accesses `/admin/audit`, page displays access restriction message: *"Super Admin Access Required"*.
  5. Responsive layout with horizontal scroll container preventing viewport overflow on tablet and mobile.
- **Independent QA Test Cases:**
  - `TC-UI-AUD-01`: Load page as `superadmin` $\rightarrow$ verify table renders 640+ historical logs with pagination controls.
  - `TC-UI-AUD-02`: Click inspection button on log row $\rightarrow$ verify JSON modal renders parsed details cleanly.
  - `TC-UI-AUD-03`: Load page as `editor_marketing` $\rightarrow$ verify UI displays clearance warning and hides audit data.

---

### Work Package 5: Defensive Polish & Defect Remediations (`PKG-4.5-05`)

#### `TASK-4.5-09`: Rate Limiter 10th Attempt Lockout Alignment (DEF-002)
- **Primary Owner:** `BackendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/app/api/admin/auth/login/route.ts`
- **Root Cause Analysis:**
  In `route.ts` (lines 44–54), when `!user` is encountered, `recordFailedLogin(username, ipAddress)` is invoked. If the IP reaches 10 failed attempts, `recordFailedLogin` marks the IP locked (`status.isLocked = true`). However, the existing code immediately returned HTTP 401 instead of checking `if (status.isLocked)` and returning HTTP 429 on that exact 10th request.
- **Code Correction Specification:**
  ```typescript
  if (!user || user.is_active !== 1) {
    const status = recordFailedLogin(username.trim(), ipAddress);
    if (status.isLocked) {
      return NextResponse.json(
        {
          error: `Maximum failed attempts reached. System locked for ${status.lockoutRemainingMinutes} minutes.`,
          code: status.reason || 'IP_BLOCKED',
          lockoutRemainingMinutes: status.lockoutRemainingMinutes,
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      {
        error: 'Invalid username or password',
        code: 'INVALID_CREDENTIALS',
        remainingAttempts: status.remainingAttempts,
      },
      { status: 401 }
    );
  }
  ```
- **Dependencies:** None.
- **Individual Acceptance Criteria:**
  1. Non-existent username attempts 1 through 9 return HTTP 401 with decreasing `remainingAttempts`.
  2. Attempt 10 returns **HTTP 429** immediately with `lockoutRemainingMinutes`.
  3. Attempt 11 returns **HTTP 429** via initial IP block check.
- **Independent QA Test Cases:**
  - `TC-RATE-01`: Run automated loop of 12 requests with fake username from test IP. Requests 1–9 must return 401; request 10 must return 429; requests 11–12 must return 429.

---

#### `TASK-4.5-10`: Admin Dashboard Dynamic Navigation Polish (DEF-06)
- **Primary Owner:** `FrontendDev` | **Independent QA:** `QAEngineer`
- **Affected Files:**
  - `src/app/admin/page.tsx`
- **Root Cause & Fix:**
  Line 82 of `src/app/admin/page.tsx` hardcoded `href="http://localhost:3000"` for "View Live Site". On the dev server (port 3001), this pointed to port 3000 rather than the active application root.
  Replace with dynamic relative root `href="/" target="_blank"`. Add module count cards for **Site Settings (9 Keys)** and **Audit Logs (640+ entries)** to the overview grid.
- **Dependencies:** None.
- **Individual Acceptance Criteria:**
  1. "View Live Site" links to `/` (opening in new tab), correctly resolving to the active host and port.
  2. Overview grid includes cards for Site Settings and Security Audit Trail.
  3. Clean compilation with zero Next.js hydration warnings.
- **Independent QA Test Cases:**
  - `TC-NAV-01`: Click "View Live Site" on `http://localhost:3001/admin` $\rightarrow$ verify new tab opens `http://localhost:3001/`.

---

### Work Package 6: Milestone 4 Master QA Audit & Pre-Production Build (`PKG-4.5-06`)

#### `TASK-4.5-11`: Independent QA: Site Settings Dual-State & Revisions Audit
- **Primary Owner:** `QAEngineer`
- **Verification Domain:** Site Settings REST API, draft persistence, publishing transaction, revision snapshot recording, and discard restoration.
- **Evidence Required:** Direct SQLite query outputs before and after publish, HTTP response bodies, and JSON audit logs.

#### `TASK-4.5-12`: Independent QA: WhatsApp Inactive Guard & Layout Sanitization
- **Primary Owner:** `QAEngineer`
- **Verification Domain:** DOM inspection of public pages to prove WhatsApp widget is completely absent (`null`), and regex grep of rendered public HTML across 5 pages proving 0 occurrences of placeholder phone or email.
- **Evidence Required:** DOM node assertion scripts, headless browser element checks, and multi-viewport screenshots.

#### `TASK-4.5-13`: Independent QA: Homepage Stats Dynamic Ribbon Verification
- **Primary Owner:** `QAEngineer`
- **Verification Domain:** `/admin/sections` stats counter editor, SQLite `page_sections.draft_content_body` vs `published_content_body`, draft isolation, and homepage hero ribbon rendering.
- **Evidence Required:** Before/after screenshots, JSON payload verification, and responsive layout checks (375px, 768px, 1280px).

#### `TASK-4.5-14`: Independent QA: Audit Log Super-Admin RBAC & Immutability
- **Primary Owner:** `QAEngineer`
- **Verification Domain:** Role-based access control (Super Admin 200 vs Editor 403), HTTP method guard (DELETE/POST returning 405), pagination and search accuracy.
- **Evidence Required:** HTTP curl logs with session cookies, status code verification, and append-only database audit count assertion.

#### `TASK-4.5-15`: Independent QA: DEF-002 Lockout & DEF-06 Dynamic Links
- **Primary Owner:** `QAEngineer`
- **Verification Domain:** Rate limiter 10th attempt lockout behavior, lockout cooldown timer, and admin dashboard navigation link integrity.
- **Evidence Required:** 12-request automated curl sequence log proving 429 on request 10, and browser click navigation verification.

#### `TASK-4.5-16`: Master 14-Table Regression Suite & Pre-Production Build
- **Primary Owner:** `QAEngineer` & `BackendDev`
- **Verification Domain:**
  1. Comprehensive automated regression test suite spanning all 14 tables:
     - `admin_users`, `site_settings`, `pages`, `page_sections`, `services`, `pricing_packages`, `portfolio_projects`, `products`, `media_files`, `media_usages`, `articles`, `contact_inquiries`, `content_revisions`, `admin_audit_logs`.
  2. Multi-viewport validation ($1280 \times 800$, $768 \times 1024$, $375 \times 812$) across all public and admin pages (0px horizontal overflow).
  3. Clean Next.js 16 production build verification (`npm run build`) on Node 20.18.0 with zero TypeScript errors and zero lint failures.
- **Evidence Required:** Test suite console log (target: 100% pass rate), `npx tsc --noEmit` exit code 0, and `npm run build` build manifest artifact.

---

## 4. Dependencies, Sequence & Gantt Execution Schedule

The sprint follows a strict **3-Phase Execution Sequence** ensuring backend foundation pre-dates UI integration and independent QA verifies every step:

```
[Phase 1: Core Engines & Backend APIs] (Duration: ~40 mins)
  ├─ TASK-4.5-01 (Site Settings API & DAL)
  ├─ TASK-4.5-05 (Stats Schema Validator)
  ├─ TASK-4.5-07 (Audit REST API - Super Admin Only)
  └─ TASK-4.5-09 (Rate Limiter DEF-002 Fix)

[Phase 2: UI Implementation & Dynamic Bindings] (Duration: ~45 mins)
  ├─ TASK-4.5-02 (Settings Admin UI) [Needs 01]
  ├─ TASK-4.5-03 (WhatsApp Widget - Disabled) [Needs 01]
  ├─ TASK-4.5-04 (Footer/Navbar Sanitization DEF-07) [Needs 01]
  ├─ TASK-4.5-06 (Stats Dynamic Ribbon DEF-04) [Needs 05]
  ├─ TASK-4.5-08 (Audit Admin UI) [Needs 07]
  └─ TASK-4.5-10 (Dashboard Dynamic Links DEF-06)

[Phase 3: Independent QA Verification & Master Build Gate] (Duration: ~50 mins)
  ├─ TASK-4.5-11 (QA: Settings & Revisions)
  ├─ TASK-4.5-12 (QA: WhatsApp Guard & Layout Purge)
  ├─ TASK-4.5-13 (QA: Stats Counter)
  ├─ TASK-4.5-14 (QA: Audit RBAC & Immutability)
  ├─ TASK-4.5-15 (QA: DEF-002 & DEF-06)
  └─ TASK-4.5-16 (Master 14-Table Regression & npm run build)
```

---

## 5. Security, RBAC & Governance Controls

| Domain | Control Policy | Implementation Mechanism | Verification Test |
| :--- | :--- | :--- | :--- |
| **Audit Logs RBAC** | Super Admin Only | JWT verification in `/api/admin/audit` checking `role === 'super_admin'`. | Editor session receives HTTP 403 Forbidden. |
| **Audit Immutability** | Read-Only API & Append-Only DB | Reject all non-GET HTTP methods (POST, PUT, PATCH, DELETE) with HTTP 405. Zero SQL delete statements. | Automated HTTP probe confirms 405 on mutating methods. |
| **Settings CSRF** | State-Changing Protection | `x-csrf-token` header validation on `PATCH`, `POST /publish`, and `POST /discard`. | Requests with missing/invalid token receive HTTP 403. |
| **Draft Isolation** | Zero Content Leakage | Public API queries strictly `published_value`. Admin edits alter only `draft_value`. | Assert public API unchanged while draft has pending changes. |
| **Rate Limiting** | Dual-Layer Brute Force Guard | In-memory sliding window + DB account tracking. Attempt 10 triggers immediate HTTP 429. | 12-request probe confirms 429 on request 10 & 11. |
| **Content Sanitization** | Anti-XSS & Prototype Poisoning | Strip raw HTML tags from setting values and JSON stat fields via schema parser. | Boundary input testing with `<script>` tags. |

---

## 6. Technical Error Escalation & AI Model Fallback Protocol

### 6.1 Root Cause & Error Escalation Procedure
If any technical defect, compilation failure, test discrepancy, or database lock error occurs:
1. **Immediate Escalation:** Teammate halts task progression and notifies `CEO` with error trace, affected file, and environment state.
2. **Root Cause Analysis:** `CEO` coordinates with `BackendDev` to diagnose the underlying mechanism (e.g., WAL lock contention, Next.js hydration mismatch, type mismatch).
3. **Targeted Solution:** A single, minimal, robust technical fix is selected. No workaround scripts or fake test passes are permitted.
4. **Developer Implementation:** The responsible developer applies the targeted fix and verifies local compilation.
5. **Independent QA Retest:** `QAEngineer` independently retests the entire failure path and documents empirical evidence.
6. **Defect Closure:** The defect is closed in the Sprint Defect Register only after `QA PASSED`.

### 6.2 AI Model Fallback Procedure
In accordance with company directives, if the assigned AI engine experiences rate limits, network resets, quota exhaustion, or repeated inference failures:
1. **Primary Model:** Google Gemini (Gemini 3.8 Flash via Antigravity, High Reasoning).
2. **First Fallback Tier:** Gemini 3.5 Pro (Deep Reasoning & Complex Architecture).
3. **Second Fallback Tier:** Claude 3.5 Sonnet / GPT-4o (High Coding & Structural Precision).
4. **Context Preservation Protocol:**
   - All shared state is preserved in persistent SQLite tables (`data/nexilanka_cms.db`) and markdown reports (`reports/`).
   - The incoming fallback model immediately reads `AGENTS.md`, `reports/SPRINT_4.5_DETAILED_IMPLEMENTATION_PLAN.md`, and the active task log.
   - Zero project context or task history is lost. Work resumes at the exact task lifecycle checkpoint.

---

## 7. Deliverables & Acceptance Checklist

Upon completion of Sprint 4.5, the following deliverables will be produced and submitted for Managing Director review:

1. **Executive Sprint Completion Report:** `reports/SPRINT_4.5_COMPLETION_REPORT.md`
2. **Independent QA Verification Report:** `reports/SPRINT_4.5_INDEPENDENT_QA_REPORT.md`
3. **Multi-Viewport Visual Evidence Portfolio:** High-resolution screenshots of `/admin/settings`, `/admin/audit`, and dynamic layout across 375px, 768px, and 1280px viewports.
4. **Audit Trail Verification Log:** `reports/evidence/sprint-4.5/audit_security_evidence.json`
5. **Rate Limiter Probe Evidence:** `reports/evidence/sprint-4.5/ratelimit_lockout_log.txt`
6. **Production Build Log:** `reports/evidence/sprint-4.5/production_build_clean.txt`
7. **Production Staging Untouched Assertion:** Verification that port 3000 and its baseline database remained 100% untouched throughout the sprint.

---

## 8. Executive Action Request & Authorization Gate

This revised, comprehensive task-by-task plan adheres to all 8 core requirements and 6 mandatory conditions established by the Managing Director.

**In compliance with governance directives:**
- **Zero source code modifications have been made.**
- **No implementation work will commence without explicit Managing Director approval.**
- **Production port 3000 remains 100% isolated and untouched.**

**Respectfully submitted for Managing Director Approval to commence Phase 1 implementation.**
