# NEXILANKA INTERNATIONAL (PVT) LTD
## MILESTONE 4 — SPRINT 4.5 DETAILED IMPLEMENTATION PLAN
### Site Settings CMS, Security Audit Trail, Dynamic Layout Bindings, Defensive Hardening & Master Regression

**Document Identifier:** `NX-PLAN-S4.5-2026-11`  
**Author:** CEO (Chief Executive AI Officer & Enterprise Coordinator)  
**Target Environment:** `http://localhost:3001` (Dev Server, Next.js 16, Node 20)  
**Baseline Environment:** `http://localhost:3000` (Production Staging, Untouched)  
**Database:** `data/nexilanka_cms.db` (SQLite WAL Mode, 14 Unified Tables)  
**Date:** November 16, 2026  
**Status:** **PENDING MANAGING DIRECTOR REVIEW & APPROVAL (NO CODE MODIFICATIONS STARTED)**

---

## 1. Executive Summary & Sprint Purpose

Sprint 4.5 represents the **final capstone sprint of Milestone 4 (CMS & Administration Platform)** for Nexilanka International (Pvt) Ltd. 

Over Sprints 4.1 through 4.4, the engineering workforce successfully delivered:
- **Sprint 4.1:** Services and Pricing Packages CMS with draft/published state isolation and optimistic concurrency control (OCC).
- **Sprint 4.2:** Portfolio Projects and Digital Hub Products CMS with automated category taxonomies and historical revision snapshots.
- **Sprint 4.3:** Articles & Insights CMS with live Markdown authoring, slug uniqueness validation, and tag management.
- **Sprint 4.4:** Enterprise Media Library with multipart WebP transcoding, EXIF stripping, interactive Media Picker modals across all 22 page sections, Contact Inquiries lead management, CSRF protection, and defensive rate limiting.

### Sprint 4.5 Objectives
Sprint 4.5 brings the entire CMS and public portal to **100% feature completeness and production readiness** by addressing the remaining architectural backlog:
1. **Global Site Settings & WhatsApp Configuration (`/admin/settings`):** Full dual-state draft/publish management for all 9 core keys in `site_settings`.
2. **Dynamic Public Layout Binding (DEF-07):** Binding `site_settings` directly to public headers, footers (replacing demo phone, email, and address), and launching a dynamic WhatsApp Floating Contact Widget.
3. **Homepage Stats Counter Dynamic Binding (DEF-04):** Transforming the hardcoded metrics ribbon on the homepage into a dynamic, CMS-editable counter linked to `page_sections.stats_counter`.
4. **Administrative Security Audit Trail Viewer (`/admin/audit`):** An enterprise-grade, filterable, searchable interface to monitor all 640+ recorded admin actions, logins, and rollbacks.
5. **Defensive Hardening (DEF-002, DEF-06):** Aligning rate-limiter lockout on attempt 10 for non-existent users (returning HTTP 429 immediately), and fixing admin dashboard links to be relative/dynamic.
6. **Milestone 4 Master QA Audit & Pre-Production Build Verification:** Multi-viewport validation (375px mobile, 768px tablet, 1280px desktop) across all 14 tables, full regression suite execution, and clean Next.js 16 production build verification (`npm run build`).

---

## 2. Technical Audit & Architecture Baseline

### 2.1 Database Schema (14 Active Tables)
All 14 tables in `data/nexilanka_cms.db` are validated and operational:
- `admin_users` (4 rows)
- `site_settings` (9 rows seeded)
- `pages` (8 rows)
- `page_sections` (22 rows)
- `services` (5 rows)
- `pricing_packages` (15 rows)
- `portfolio_projects` (6 rows)
- `products` (4 rows)
- `media_files` (4 rows)
- `media_usages` (0 rows)
- `articles` (5 rows)
- `contact_inquiries` (42 rows)
- `content_revisions` (82 rows)
- `admin_audit_logs` (640 rows)

---

## 3. Work Breakdown Structure & Task Specifications

### Work Package 1: Site Settings & Global SEO CMS (PKG-4.5-01)
- `TASK-4.5-01`: Site Settings Core Engine & REST API (`src/lib/cms/settings.ts`, `/api/admin/settings`) [`BackendDev`]
- `TASK-4.5-05`: Site Settings Admin Management Interface (`src/app/admin/settings/page.tsx`) [`FrontendDev`]

### Work Package 2: Dynamic Public Layout & WhatsApp Widget (PKG-4.5-02)
- `TASK-4.5-07`: Dynamic WhatsApp Floating Contact Widget (`src/components/WhatsAppWidget.tsx`) [`FrontendDev`]
- `TASK-4.5-08`: Dynamic Contact & Address Layout Binding (`src/components/Footer.tsx`, `Navbar.tsx`) (DEF-07) [`FrontendDev`]

### Work Package 3: Homepage Stats Counter Dynamic Binding (PKG-4.5-03)
- `TASK-4.5-04`: Stats Counter Schema Validation & Section Body Parser (DEF-04) [`BackendDev`]
- `TASK-4.5-09`: Dynamic Stats Ribbon Rendering on Homepage (`HomeClientView.tsx`, `/admin/sections/page.tsx`) [`FrontendDev`]

### Work Package 4: Administrative Security Audit Trail Viewer (PKG-4.5-04)
- `TASK-4.5-03`: Paginated Audit Log REST API & Query Service (`/api/admin/audit/route.ts`) [`BackendDev`]
- `TASK-4.5-06`: Security Audit Trail Admin Interface (`/admin/audit/page.tsx`) [`FrontendDev`]

### Work Package 5: Defensive Polish & Rate Limiting Correction (PKG-4.5-05)
- `TASK-4.5-02`: Rate Limiter Lockout Response Alignment (DEF-002) (`src/app/api/admin/auth/login/route.ts`) [`BackendDev`]
- `TASK-4.5-10`: Admin Dashboard Overview Polish & Dynamic Links (DEF-06) (`src/app/admin/page.tsx`) [`FrontendDev`]

### Work Package 6: Milestone 4 Master QA Audit & Pre-Production Build Verification (PKG-4.5-06)
- `TASK-4.5-11`: Independent QA Testing — Settings, WhatsApp & Layout Binding [`QAEngineer`]
- `TASK-4.5-12`: Independent QA Testing — Audit Log Viewer & Filtering [`QAEngineer`]
- `TASK-4.5-13`: Independent QA Testing — DEF-002 Rate Limiter Verification [`QAEngineer`]
- `TASK-4.5-14`: Multi-Viewport Visual Audit & Screenshot Capture (375px, 768px, 1280px) [`QAEngineer`]
- `TASK-4.5-15`: Master 14-Table Automated Regression Suite [`QAEngineer`]
- `TASK-4.5-16`: Next.js 16 Production Build Verification (`npm run build`) [`QAEngineer` & `BackendDev`]

---

## 4. Mandatory QA-First Protocol & Lifecycle Definition
Strict state progression:
`IMPLEMENTATION IN PROGRESS` -> `READY FOR QA` -> `QA FAILED` -> `FIX IN PROGRESS` -> `RETEST REQUIRED` -> `QA PASSED` -> `COMPLETED`.

---

## 5. Risk Assessment & Operational Safeguards
1. Port 3000 staging baseline strictly isolated and untouched.
2. Node.js 20 environment enforcement for binary compatibility (`better-sqlite3`).
3. SQLite WAL mode with 5000ms busy timeout.
4. Turbopack dev compile resilience with condition-based DOM element checking.

---

## 6. Executive Recommendation & Action Request
Plan submitted for formal review. In compliance with directives, all implementation remains paused pending explicit authorization.
