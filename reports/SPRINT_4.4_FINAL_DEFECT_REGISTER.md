# Nexilanka International (Pvt) Ltd
## Milestone 4 — Sprint 4.4: Final Defect Register & Resolution Log

- **Document Reference:** `reports/SPRINT_4.4_FINAL_DEFECT_REGISTER.md`
- **Date of Verification:** November 16, 2026
- **Lead QA Engineer:** QAEngineer (Lead QA & Security Verification)
- **Executive Coordinator:** CEO (Chief Executive AI Officer)
- **Status:** ALL DEFECTS CLOSED & VERIFIED (0 OPEN DEFECTS)

---

### 1. Defect Summary Table

| Defect ID | Module | Severity | Summary | Root Cause | Fix Applied | Verification Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DEF-4.4-001** | CMS Section Editor | HIGH | Page Sections editor lacked direct Media Picker modal integration | Section editor only exposed raw JSON / custom styles textarea without visual media picker modal. | Integrated `MediaPickerModal`, asset URL assignment, thumbnail preview, and removal triggers into `src/app/admin/sections/page.tsx`. | Automated tests `PICK-CMS-01` to `PICK-CMS-06` PASS. | **CLOSED** |
| **DEF-4.4-002** | Contact API | MEDIUM | Missing input boundary checks on contact submission payload | No maximum length constraints existed for `fullName` (150 chars), `email` (254 chars), and `message` (5000 chars). | Added strict character boundary checks and error code `INPUT_TOO_LONG` in `src/lib/cms/inquiries.ts` and `src/app/api/contact/route.ts`. | Automated test `INQ-SEC-05` PASS. | **CLOSED** |
| **DEF-4.4-003** | Contact API | MEDIUM | Rapid duplicate contact submissions allowed | Rapid double-clicks or bot retries generated duplicate database entries. | Added 60-second sliding duplicate detection in `src/lib/cms/inquiries.ts` rejecting identical email and message with `DUPLICATE_SUBMISSION`. | Automated test `INQ-SEC-08` PASS. | **CLOSED** |
| **DEF-4.4-004** | Admin APIs | LOW | Inconsistent pagination metadata across admin endpoints | `/api/admin/media` and `/api/admin/inquiries` returned pagination fields inside a nested object while consumers expected top-level fields. | Updated both route handlers to return both top-level (`total`, `page`, `limit`, `totalPages`) and nested `pagination` object. | Automated test `test-sprint-4.4.ts` PASS. | **CLOSED** |
| **DEF-4.4-005** | Articles API | LOW | Article creation POST return shape mismatch | Handler returned `{ success: true, article }` whereas some callers looked for `data.id`. | Updated `src/app/api/admin/articles/route.ts` to return `{ success: true, article: result, ...result }`. | Automated test `PICK-CMS-07` PASS. | **CLOSED** |
| **DEF-4.4-006** | Admin Layout & Responsiveness | MEDIUM | Horizontal overflow detected on tablet (768px) and mobile (375px) | Public `Navbar` and `Footer` with unconstrained natural logo dimensions (810px) rendered on `/admin` routes; fixed-width elements in admin header. | 1. Excluded public `Navbar` and `Footer` on `/admin/*` routes in `Navbar.tsx` and `Footer.tsx`.<br>2. Added `overflow-x-hidden` on admin shell, responsive text truncation in admin layout header, and wrapped MIME filter buttons. | Multi-viewport CDP audit: 0px horizontal overflow across 1280px, 768px, and 375px (`horizontal_overflow_audit.json`). | **CLOSED** |

---

### 2. Defect Resolution Details & Engineering Notes

#### DEF-4.4-001: CMS Section Editor Media Picker Integration
- **Component Modified:** [`src/app/admin/sections/page.tsx`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/app/admin/sections/page.tsx)
- **Technical Fix:**
  - Added `editCustomStyles` state variable storing JSON background styling.
  - Rendered `MediaPickerModal` triggered by a "Browse Media Library" button with Lucide Sparkles icon.
  - Automatically parses and updates `custom_styles.backgroundImage`, displaying thumbnail preview with asset dimensions.
  - Promotes draft styling to `published_custom_styles` upon section publishing.
- **Verification:** Verified across all 22 page sections covering Homepage, About, Services, Portfolio, Products, Insights, Careers, and Contact.

#### DEF-4.4-002: Contact Form Boundary Validation
- **Component Modified:** [`src/lib/cms/inquiries.ts`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/lib/cms/inquiries.ts)
- **Technical Fix:** Added checks for `fullName.length > 150`, `email.length > 254`, `message.length > 5000` returning HTTP 400 with `code: 'INPUT_TOO_LONG'`.
- **Verification:** Verified via test suite `INQ-SEC-05`.

#### DEF-4.4-003: Rapid Duplicate Submission Protection
- **Component Modified:** [`src/lib/cms/inquiries.ts`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/lib/cms/inquiries.ts)
- **Technical Fix:** Added SQLite query searching for existing submissions with identical email and message submitted within 60 seconds. Returns HTTP 400 with `code: 'DUPLICATE_SUBMISSION'`.
- **Verification:** Verified via test suite `INQ-SEC-08`.

#### DEF-4.4-006: Responsive Admin Layout & Zero Horizontal Overflow
- **Components Modified:**
  - [`src/app/admin/layout.tsx`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/app/admin/layout.tsx)
  - [`src/app/admin/media/page.tsx`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/app/admin/media/page.tsx)
  - [`src/components/Navbar.tsx`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/components/Navbar.tsx)
  - [`src/components/Footer.tsx`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/components/Footer.tsx)
- **Technical Fix:** Excluded marketing header/footer from `/admin/*`, added `overflow-x-hidden` on admin shell, responsive text truncation in admin layout header, wrapped MIME filter buttons, and added `overflow-x-auto` to list view table.
- **Verification:** Chrome DevTools Protocol automation confirmed `document.documentElement.scrollWidth === document.documentElement.clientWidth` across 1280px, 768px, and 375px viewports with zero uncaught console errors.

---

### 3. Final Signoff
All 6 defects identified during Sprint 4.4 gap verification have been remediated, independently tested, and closed with empirical test logs and visual evidence. There are **0 open defects**.
