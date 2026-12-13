# SPRINT 4.2 DEFECT REGISTER
## Sprint 4.2 Quality Assurance & Defect Tracking Log

**Company:** Nexilanka International (Pvt) Ltd  
**Sprint:** Milestone 4 — Sprint 4.2  
**Auditor:** QAEngineer  
**Supervising Executive:** CEO  
**Date:** November 15, 2026  

---

## 1. Sprint 4.2 Defect Log

| Defect ID | Severity | Subsystem | Description | Root Cause | Remediation | Status |
|:---:|:---:|---|---|---|---|:---:|
| **DEF-4.2-01** | `LOW` | Test Harness / Entity Encoding | Initial assertion for published title `PORT-ISO-08` failed against server-rendered HTML. | React server component encodes ampersands as `&amp;` in HTML output (`Aura Luxury Resorts &amp; Private Villas`). | Updated assertion to accept standard HTML entity encoding for `&`. | **RESOLVED & VERIFIED** |
| **DEF-4.2-02** | `LOW` | Test Session Initialization | Test runner initially passed raw object `{ token, csrfToken }` into session cookie instead of JWT string. | `createSessionToken` returns a structured object. | Fixed session cookie assignment to extract `.token`. Verified 200 OK across all routes. | **RESOLVED & VERIFIED** |

---

## 2. In-Scope Defect Summary

- **Total In-Scope Defects Identified**: 2 (both low severity in test runner harness).
- **Total Defects Resolved & Verified**: 2 (100%).
- **Unresolved In-Scope Critical / High / Medium Defects**: **0 (None)**.
- **Sprint 4.2 Quality Gate**: **PASSED**.
