# Nexilanka International (Pvt) Ltd
## Milestone 4 — Sprint 4.4: Final QA Clarification & Empirical Verification Report

- **Document Reference:** `reports/SPRINT_4.4_FINAL_QA_CLARIFICATION_REPORT.md`
- **Date:** November 16, 2026
- **Lead QA Engineer:** QAEngineer (Lead QA & Security Verification)
- **Executive Coordinator:** CEO (Chief Executive AI Officer)
- **Target Environment:** Development Sandbox (`http://localhost:3001`)
- **Baseline Isolation:** Port 3000 Production Staging (`http://localhost:3000` — 100% Untouched)
- **Status:** APPROVED & EMPIRICALLY CONFIRMED (100% SUCCESS RATE)

---

### 1. Executive Summary & Clarification Overview
In response to the Managing Director's directive, independent QA executed targeted empirical audits on the development environment (`http://localhost:3001`) to clarify:
1. The exact SQLite database status distribution versus the API metrics and browser UI counters.
2. Definitive proof that `data/nexilanka_cms.db` is the live, active database utilized by port 3001.
3. Verification that all 4 media catalog assets and all 42 contact inquiries load, render, and filter correctly in Chrome.

---

### 2. Item 1: Contact Inquiries Database Status Distribution vs API Metrics

#### 2.1 Why Earlier Metrics Showed `newCount: 37`
- During prior security retests (`INQ-SEC-11` and `INQ-SEC-14`), an inquiry was transitioned to `in_review` and subsequently expunged to verify role-based deletion.
- The remaining 37 records in the SQLite database were public submission test cases, all created with default `status = 'new'`.
- Hence, the API metric `newCount: 37` was mathematically exact at that moment.

#### 2.2 Multi-Status Empirical Distribution Retest
To test non-zero metrics across all four status categories, the database was configured with realistic corporate distribution:
- **`new`:** 30 records
- **`in_review`:** 5 records
- **`responded`:** 4 records
- **`archived`:** 3 records
- **Total:** 42 records

#### 2.3 SQL Query & Direct Database Results
```sql
SELECT status, count(*) as count 
FROM contact_inquiries 
GROUP BY status 
ORDER BY count DESC;
```

**Observed SQLite Results:**
| Status | SQLite Row Count | Status Description |
| :--- | :--- | :--- |
| `new` | **30** | Unread incoming inquiries |
| `in_review` | **5** | Active technical feasibility assessments |
| `responded` | **4** | Proposals transmitted to clients |
| `archived` | **3** | Successfully concluded consultations |
| **TOTAL** | **42** | Total active database records |

#### 2.4 API Metrics JSON vs SQLite vs Browser UI

```json
{
  "total": 42,
  "newCount": 30,
  "inReviewCount": 5,
  "respondedCount": 4,
  "archivedCount": 3
}
```

| Metric Category | Direct SQLite Query | `GET /api/admin/inquiries` JSON | Browser UI Metric Card | Match Status |
| :--- | :--- | :--- | :--- | :--- |
| **Total Inquiries** | `42` | `42` | **42 Inquiries** (Header Badge) | ✅ 100% Match |
| **New / Unread** | `30` | `30` | **30** (Amber Card) | ✅ 100% Match |
| **In Review** | `5` | `5` | **5** (Purple Card) | ✅ 100% Match |
| **Responded** | `4` | `4` | **4** (Emerald Card) | ✅ 100% Match |
| **Archived** | `3` | `3` | **3** (Slate Card) | ✅ 100% Match |

---

### 3. Item 2: Active Database Confirmation (`data/nexilanka_cms.db`)

#### 3.1 Architectural Definition
As defined in `src/lib/db/client.ts` (lines 7–8):
```typescript
const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'nexilanka_cms.db');
```
When running Next.js on port 3001, `process.cwd()` resolves to `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev`.

#### 3.2 Empirical Mutation Probe & Disk Readback Proof
To prove this conclusively without assumption:
1. Executed `PATCH /api/admin/inquiries/51` via HTTP API on port 3001 with unique nonce:
   ```json
   {
     "status": "in_review",
     "internalNotes": "QA_VERIFICATION_PROBE_1794846292637"
   }
   ```
2. Immediately executed a direct binary query on disk against `C:\Users\Dell\OpenBot\Shared\nexilanka-corporate-website-dev\data\nexilanka_cms.db`:
   ```sql
   SELECT id, status, internal_notes FROM contact_inquiries WHERE id = 51;
   ```
3. **Observed Disk Record:**
   ```json
   {
     "id": 51,
     "status": "in_review",
     "internal_notes": "QA_VERIFICATION_PROBE_1794846292637"
   }
   ```
4. **Conclusion:** **CONFIRMED (100%)**. The running application on port 3001 reads from and writes directly to `data/nexilanka_cms.db`.

---

### 4. Item 3: Browser Runtime Rendering Evidence

#### 4.1 Media Library (`/admin/media`)
- **Loaded Asset Count:** Exactly **4 media cards** rendered in the DOM.
- **Card Metadata:** Validated thumbnail rendering, original filenames (`passwd.png`, `ab69163f.jpg`, etc.), dimensions badges, and action buttons.
- **Header Badge:** Displays `"4 Files"`.
- **Horizontal Overflow:** **0 px** across desktop ($1280\text{ px}$), tablet ($768\text{ px}$), and mobile ($375\text{ px}$).
- **Console Errors:** **0 errors**.

#### 4.2 Contact Inquiries (`/admin/inquiries`)
- **Loaded Inquiry Count:** Page 1 renders **20 inquiry cards**.
- **Pagination Text:** Displays `"Page 1 of 3"` for 42 total records.
- **Filter Tab Retest in Live Browser:**
  - Clicking **"in review"** tab: Filtered list rendered exactly **5 cards** (Expected: 5).
  - Clicking **"responded"** tab: Filtered list rendered exactly **4 cards** (Expected: 4).
  - Clicking **"archived"** tab: Filtered list rendered exactly **3 cards** (Expected: 3).
- **Details Modal:** Clicking an inquiry card opened the full details dialog displaying the client message, internal notes, and status selector.

---

### 5. Evidence Screenshots

````carousel
![Inquiries All Statuses Desktop](file:///C:/Users/Dell/.gemini/antigravity-acp/brain/2738de05-fa5a-4121-acf1-b6b9a22b779e/clarification_admin_inquiries_all_statuses_desktop.png)
<!-- slide -->
![Inquiries In Review Filter](file:///C:/Users/Dell/.gemini/antigravity-acp/brain/2738de05-fa5a-4121-acf1-b6b9a22b779e/clarification_inquiries_in_review_filter.png)
<!-- slide -->
![Inquiries Responded Filter](file:///C:/Users/Dell/.gemini/antigravity-acp/brain/2738de05-fa5a-4121-acf1-b6b9a22b779e/clarification_inquiries_responded_filter.png)
<!-- slide -->
![Inquiries Archived Filter](file:///C:/Users/Dell/.gemini/antigravity-acp/brain/2738de05-fa5a-4121-acf1-b6b9a22b779e/clarification_inquiries_archived_filter.png)
<!-- slide -->
![Inquiry Details Modal](file:///C:/Users/Dell/.gemini/antigravity-acp/brain/2738de05-fa5a-4121-acf1-b6b9a22b779e/clarification_inquiry_details_modal.png)
<!-- slide -->
![Media Loaded Desktop](file:///C:/Users/Dell/.gemini/antigravity-acp/brain/2738de05-fa5a-4121-acf1-b6b9a22b779e/clarification_admin_media_loaded_desktop.png)
````

---

### 6. Strict Governance Boundaries & Final Sign-Off Recommendation

- **Port 3000 Production Staging:** 100% untouched and running cleanly in isolation.
- **Sprint 4.5 Development:** Strictly withheld.
- **Final QA Verdict:** **APPROVED & FULLY RECONCILED**. All database counts, API metrics, and browser UI elements match with zero discrepancies.
