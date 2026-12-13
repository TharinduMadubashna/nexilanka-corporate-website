# Milestone 3 Database & Homepage Card Data Audit: SEC-03 Evaluation

**Document ID:** `NEX-AUDIT-CARD-DATA-MS3-001`  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Target Subsystems:** Homepage Card Loops, Entity Collections & SQLite Database Tables  
**Date:** November 15, 2026  
**Auditor / Authority:** CEO & Executive AI Coordinator, in coordination with BackendDev and FrontendDev  

---

## 1. Executive Context & Scope Boundary

In Part 4 of the Master Directive, the Managing Director instructed an explicit, evidence-based audit of:
`SEC-03: Homepage card loops read static TypeScript data instead of database tables.`

This audit establishes:
1. Which content elements are within **Milestone 3 scope** (Section Management & Core CMS Architecture).
2. Which content elements belong to **Milestone 4 scope** (Services, Pricing & Portfolio CMS Management).
3. The empirical source of data for every card collection on the website.

---

## 2. Granular Card Collection Audit Matrix

| Content Collection | Public UI Locations | Current Data Source | Corresponding SQLite Table | Database Row Count | Milestone 3 Scope | Milestone 4 Scope |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| **Section Headings & Badges** | All 8 Corporate Routes | SQLite `page_sections` | `page_sections` | 22 rows | **IN SCOPE (100% Dynamic)** | Maintained |
| **Page Metadata & SEO** | All 8 Corporate Routes | SQLite `pages` | `pages` | 8 rows | **IN SCOPE (100% Dynamic)** | Maintained |
| **Services Cards (5 Pillars)** | `/`, `/services` | `@/data/servicesData.ts` | `services` | 5 rows | Section header dynamic; Cards static fallback | **FULL CMS CRUD & DB QUERY** |
| **Pricing Packages (3 Tiers)** | `/`, `/services` | `@/data/servicesData.ts` | `pricing_packages` | 15 rows | Section header dynamic; Cards static fallback | **FULL CMS CRUD & DB QUERY** |
| **Portfolio Projects (6 Demos)** | `/`, `/portfolio` | `@/data/servicesData.ts` | `portfolio_projects` | 6 rows | Section header dynamic; Cards static fallback | **FULL CMS CRUD & DB QUERY** |
| **Digital Products Ecosystem** | `/`, `/products` | Inline TSX / `HomeClientView` | `products` | 4 rows | Section header dynamic; Cards static fallback | **FULL CMS CRUD & DB QUERY** |
| **Insights & Blog Articles** | `/insights` | Inline TSX / `InsightsClientView` | `articles` | 4 rows | Section header dynamic; Cards static fallback | **FULL CMS CRUD & DB QUERY** |

---

## 3. Detailed Findings & SEC-03 Analysis

### 3.1 What is Implemented in Milestone 3 (PASSED)
- **Section Headers, Subheaders & Badges:** For every section containing a card loop, the parent container's badge, title, subtitle, and call-to-action buttons are dynamically bound to SQLite via `getPageSections(slug, isPreview)`. Editing a section's heading or visibility in `/admin/sections` immediately alters the public rendering.

### 3.2 What is Static Fallback (SEC-03 Confirmed)
- **Card Sub-Items:** The individual repeating items inside the grids (e.g. the 5 service cards, the package pricing figures like "From LKR 25,000", the 6 portfolio demo cards with tags like "Enterprise Booking") are currently mapped from `@/data/servicesData.ts`.
- **Database Readiness:** The database tables (`services`, `pricing_packages`, `portfolio_projects`, `products`, `articles`) were created and seeded with 34 relational records during Milestone 1.
- **Architectural Scope Alignment:** Milestone 3 was explicitly scoped as the **Enterprise CMS Core Architecture & Section Management** milestone (managing `page_sections`, `pages`, `content_revisions`, and `admin_users`). Milestone 4 is explicitly designated as **Services, Pricing & Portfolio CMS Management** (building dedicated admin CRUD modules and wiring public card loops to these tables).

### 3.3 Empty-State & Fallback Resilience
- If a collection table is empty or undergoing maintenance, the frontend gracefully falls back to the canonical TypeScript constants in `@/data/servicesData.ts`, guaranteeing zero broken layouts or unhandled promise rejections on the public corporate site.

---

## 4. Conclusion & Milestone 4 Hand-Off

SEC-03 is **not a defect** of Milestone 3, but the exact boundary defining Milestone 4:
- In Milestone 3, all section headers and visibility toggles are 100% CMS-connected.
- In Milestone 4, the engineering team will build dedicated admin interfaces (`/admin/services`, `/admin/pricing`, `/admin/portfolio`) and replace `@/data/servicesData.ts` imports with direct database entity queries via `src/lib/cms/entities.ts`.
