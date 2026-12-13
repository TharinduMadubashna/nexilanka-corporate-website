# Sprint 4.3 Defect Register & Resolution Log

**Company:** Nexilanka International (Pvt) Ltd  
**Project:** Nexilanka Corporate Platform (Dev Workspace)  
**Coordinator:** CEO  
**QA Lead:** QAEngineer  
**Date:** November 15, 2026  
**Status:** **ALL DEFECTS RESOLVED — 0 OPEN ISSUES**  

---

## Defect Summary Table

| Defect ID | Severity | Category | Component | Root Cause | Resolution | Verification Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `DEF-4.3-01` | Medium | Tooling / Env | Visual Evidence Capture | Global `WebSocket` constructor in Node.js v20 requires the `--experimental-websocket` runtime flag. | Configured `$env:NODE_OPTIONS = "--experimental-websocket"` in screenshot capture task. | **VERIFIED RESOLVED** — All 7 screenshots captured. |
| `DEF-4.3-02` | Low | Infrastructure | Baseline Dev Server | Port 3000 baseline production process halted during daemon restart, causing `ECONNREFUSED` on Milestone 3 regression test. | Restarted baseline Next.js server on port 3000; re-ran full audit suite. | **VERIFIED RESOLVED** — All 27/27 Milestone 3 tests passed. |

---

## Detailed Defect Investigation & Resolution Logs

### Defect `DEF-4.3-01`: WebSocket Constructor in Headless CDP Script
- **Symptom:** `scripts/capture-sprint-4.3-qa.ts` threw `ReferenceError: WebSocket is not defined` when attempting to open a CDP session to headless Chrome.
- **Root Cause:** In Node.js v20.18.0, the native `WebSocket` API is an experimental feature requiring the `--experimental-websocket` flag to be exposed in the global execution scope.
- **Fix:** Provided `$env:NODE_OPTIONS = "--experimental-websocket"` when invoking `npx tsx scripts/capture-sprint-4.3-qa.ts`.
- **Validation:** CDP WebSocket connected immediately; all 7 multi-viewport screenshots captured with zero errors.

### Defect `DEF-4.3-02`: Baseline Port 3000 Server Downtime on Server Restart
- **Symptom:** `scripts/execute-milestone3-qa-audit.ts` reported `TypeError: fetch failed (ECONNREFUSED)` during Module J (Port 3000 baseline regression check).
- **Root Cause:** The system daemon restart terminated all background processes, including the baseline Next.js 14 process on port 3000.
- **Fix:** Restarted the Next.js dev server for `nexilanka-corporate-website` on port 3000 via background daemon task.
- **Validation:** Retested `execute-milestone3-qa-audit.ts`; 27/27 test cases passed cleanly, confirming port 3000 and port 3001 parity.

---

## Current Defect Status
- **Critical / High Defects:** 0
- **Medium Defects:** 0
- **Low Defects:** 0
- **Total Open Defects:** **0**
