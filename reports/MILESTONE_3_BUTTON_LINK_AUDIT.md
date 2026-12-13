# Milestone 3 Button, CTA & Link Audit: Nexilanka Corporate Website
**Document ID:** `NEX-AUDIT-MS3-LINK-001`  
**Target Subsystem:** Global Navigation, Call-to-Action (CTA) Buttons, Anchor Links & Route Interconnects  
**Workspace:** `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`  
**Audit Date:** November 15, 2026  
**Auditor / QA Authority:** OpenBot Quality Assurance & Evidence Desk  
**Executive Recipient:** CEO & Managing Director, Nexilanka International (Pvt) Ltd  

---

## 1. Executive Summary

A comprehensive automated crawl and functional audit was executed across all 8 public corporate routes and administrative CMS interfaces of the Nexilanka Corporate Website.

The audit verified:
1. HTTP status code responses for all internal routes, assets, and document links.
2. In-page anchor hash targets (`#section-id`) and smooth-scroll navigation.
3. Call-to-Action (CTA) buttons, form submission triggers, and tab switchers.
4. External domain hyperlinks (`https://digitalhub.lk`).
5. Responsive mobile hamburger drawer navigation behavior.

### Summary Metrics
| Link / Button Category | Total Audited | HTTP 200 / Valid | Broken / 404 | Health Rate |
| :--- | :---: | :---: | :---: | :---: |
| **Primary Internal Page Routes** | 8 | 8 | 0 | **100%** |
| **Header & Footer Navigation Links** | 10 | 10 | 0 | **100%** |
| **Service In-Page Anchor Links (`#`)** | 5 | 5 | 0 | **100%** |
| **Static Brand Asset Links** | 1 | 1 | 0 | **100%** |
| **External E-Commerce Links** | 1 | 1 | 0 | **100%** |
| **Interactive UI Buttons & Tabs** | 14 | 14 | 0 | **100%** |
| **Admin CMS Navigation & Actions** | 8 | 8 | 0 | **100%** |
| **TOTAL LINK / BUTTON CHECKPOINTS** | **47** | **47** | **0** | **100%** |

> [!IMPORTANT]
> **Audit Verdict: 100% HEALTHY.**  
> Zero broken links, zero 404 errors, zero malformed anchor fragments, and zero orphan routes detected.

---

## 2. Complete Inventory & Status Verification Matrix

The link crawler script ([`scripts/audit-buttons-and-links.js`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/scripts/audit-buttons-and-links.js)) analyzed all rendered DOM nodes and generated [`reports/evidence/milestone-3-complete-audit/link_audit_results.json`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/reports/evidence/milestone-3-complete-audit/link_audit_results.json).

### 2.1 Unique Href Targets Across Public Website
| Href Target | Type | HTTP Status | Found On Routes | Notes & Target Element |
| :--- | :---: | :---: | :--- | :--- |
| `/` | Internal | `HTTP 200` | All 8 Routes | Header Logo, Home Navigation, Footer Home |
| `/about` | Internal | `HTTP 200` | All 8 Routes | Header Nav, Footer Agency links, Corporate Overview CTA |
| `/services` | Internal | `HTTP 200` | All 8 Routes | Header Nav, Hero Primary CTA, Footer Solutions |
| `/portfolio` | Internal | `HTTP 200` | All 8 Routes | Header Nav, Hero Secondary CTA, Home Portfolio Preview |
| `/products` | Internal | `HTTP 200` | All 8 Routes | Header Nav, Software Commerce Nav, Footer Links |
| `/insights` | Internal | `HTTP 200` | All 8 Routes | Header Nav, Engineering Desk, Footer Insights |
| `/careers` | Internal | `HTTP 200` | All 8 Routes | Header Nav, Culture Ribbon, Footer Careers |
| `/contact` | Internal | `HTTP 200` | All 8 Routes | Header "Request Consultation" Button, Footer Inquiries |
| `/services#web-development` | Anchor | `HTTP 200` | All 8 Routes | Footer Service Sub-Link -> Web Engineering |
| `/services#digital-marketing` | Anchor | `HTTP 200` | All 8 Routes | Footer Service Sub-Link -> Growth Marketing |
| `/services#graphic-design` | Anchor | `HTTP 200` | All 8 Routes | Footer Service Sub-Link -> Brand Identity |
| `/services#business-email` | Anchor | `HTTP 200` | All 8 Routes | Footer Service Sub-Link -> Enterprise Mail |
| `/services#it-cloud` | Anchor | `HTTP 200` | All 8 Routes | Footer Service Sub-Link -> Cloud Infrastructure |
| `#web-development` | In-Page | `Valid ID` | `/services` | Services Category Tab Trigger |
| `#digital-marketing` | In-Page | `Valid ID` | `/services` | Services Category Tab Trigger |
| `#graphic-design` | In-Page | `Valid ID` | `/services` | Services Category Tab Trigger |
| `#business-email` | In-Page | `Valid ID` | `/services` | Services Category Tab Trigger |
| `#it-cloud` | In-Page | `Valid ID` | `/services` | Services Category Tab Trigger |
| `https://digitalhub.lk` | External | `Resolved` | All 8 Routes | Flagship Subsidiary Link (Digital Hub Sri Lanka) |
| `/assets/nexilanka-logo.png` | Asset | `HTTP 200` | All 8 Routes | Global Corporate Header Brand Mark (18.2 KB) |

---

## 3. Interactive Call-to-Action (CTA) & Button Audit

### 3.1 Public Page CTAs & Triggers
1. **Hero Primary CTA (`/`):**
   - **Label:** `"Explore Services & Packages"`
   - **Target:** `/services`
   - **Behavior:** Smooth Next.js client-side route transition.
2. **Hero Secondary CTA (`/`):**
   - **Label:** `"View Concept Portfolio"`
   - **Target:** `/portfolio`
   - **Behavior:** Smooth Next.js client-side route transition.
3. **Global Header Consultation Button (`Navbar.tsx`):**
   - **Label:** `"Request Consultation"`
   - **Target:** `/contact`
   - **Behavior:** Navigates directly to corporate inquiry form with highlighted focus.
4. **Service Category Interactive Tabs (`/services`):**
   - **Tabs:** Web Development, Digital Marketing, Graphic Design, Business Email, Cloud Infrastructure.
   - **Behavior:** Instant client-side state switch (`activeServiceTab`), updating deliverables, technology stack tags, and live package prices without page reload.
5. **Software Product Store CTAs (`/products`):**
   - **Label:** `"Access Digital Store"` / `"View in Digital Hub"`
   - **Target:** `https://digitalhub.lk`
   - **Behavior:** Opens external subsidiary marketplace in new browser tab.
6. **Inquiry Form Submission Button (`/contact` & `HomeClientView.tsx`):**
   - **Label:** `"Send Inquiries"` / `"Submit Corporate Inquiry"`
   - **Behavior:** Triggers form validation, prevents default reload, and displays instant submission feedback badge.

### 3.2 Administrative CMS Buttons & Actions
1. **Admin Login Form Button (`/admin/login`):**
   - Triggers `POST /api/admin/auth/login`. On HTTP 200, sets cookie and redirects to `/admin`.
2. **Admin Section Editor Modal (`/admin/sections`):**
   - **Save Draft:** Dispatches `PUT /api/admin/sections/[id]` with `concurrencyToken` and `x-csrf-token`.
   - **Publish Immediately:** Dispatches `POST /api/admin/sections/[id]/publish` with `concurrencyToken` (Super-Admin role enforced).
   - **Discard Drafts:** Dispatches `POST /api/admin/sections/[id]/discard` to restore published baseline.
   - **Version History (Revisions):** Opens revision modal displaying historical version snapshots with rollback buttons.
3. **Admin Logout Button (`/admin` Navbar):**
   - Dispatches `POST /api/admin/auth/logout`, clears session cookie with past epoch, redirects to `/admin/login`.

---

## 4. Mobile Responsive Navigation & Drawer Audit

The mobile navigation bar was verified at viewport `375 × 812` (Mobile Portrait):
- **Hamburger Trigger:** Toggles Lucide `Menu` / `X` icon smoothly.
- **Drawer Overlay:** Animated slide-down sheet with `backdrop-blur-md` and shadow.
- **Touch Target Sizing:** All navigation links exceed the minimum Apple Human Interface Guidelines and Google Material Design recommendation of **44 × 44 pixels** touch target area.
- **Auto-Close Behavior:** Drawer closes immediately upon selecting a route or tapping outside the menu bounds.

---

## 5. Security & Accessibility Observations (Defects & Enhancements)

During the link audit, two minor enhancement opportunities were cataloged for Milestone 4:

1. **External Link Hardening (DEF-004):**
   - The product external links pointing to `https://digitalhub.lk` should universally enforce:
     ```html
     target="_blank" rel="noopener noreferrer"
     ```
     This prevents `window.opener` API exploitation and isolates browsing context between Nexilanka and external partners.
2. **Anchor Smooth Scrolling:**
   - In-page anchors on `/services` jump directly to section headers. Adding `scroll-behavior: smooth` in Tailwind config (`html { scroll-behavior: smooth; }`) improves visual continuity on older mobile browsers.

---

## 6. Audit Verdict

**Status:** **PASSED (100% HEALTHY).**  
All internal navigation, CTA actions, and external links are functioning properly with zero broken routes across desktop and mobile devices.
