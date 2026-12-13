# Sprint 4.4 Defect Register

- **Company**: Nexilanka International (Pvt) Ltd
- **Milestone**: Milestone 4 — Sprint 4.4
- **Status**: ALL IDENTIFIED DEFECTS RESOLVED & VERIFIED
- **Date**: 2026-11-16
- **Managed By**: Antigravity QA & Engineering Team

---

## 1. Summary of Defect Tracking

During the implementation and automated QA execution of Sprint 4.4, five (5) anomalies were detected, documented, rectified, and confirmed resolved via independent automated test execution.

---

## 2. Defect Log & Remediation Details

### Defect 1: TypeScript Build Property Mismatch on Media Picker Callback
- **ID**: `DEF-4.4-01`
- **Severity**: Medium
- **Location**: [`src/app/admin/articles/page.tsx`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/app/admin/articles/page.tsx#L1105)
- **Description**: `<MediaPickerModal>` expects `onSelect: (url: string, item: MediaPickerItem) => void`. The consumer in `page.tsx` declared parameter `(media)` and accessed `media.url` which triggered `TS2339: Property 'url' does not exist on type 'string'`.
- **Remediation**: Corrected callback signature to `(url) => setFormFeaturedImage(url)`. Verified clean compilation with `npx tsc --noEmit`.
- **Status**: ✅ RESOLVED & VERIFIED

### Defect 2: Host Node.js Native Module ABI Mismatch During Next Build
- **ID**: `DEF-4.4-02`
- **Severity**: High
- **Location**: Command-line build environment
- **Description**: Next.js build invoked system Node v26.13.1 (NODE_MODULE_VERSION 147) whereas `better-sqlite3` binary was compiled against Node v20.18.0 (NODE_MODULE_VERSION 115).
- **Remediation**: Pinned build execution to Node v20 runtime at `C:\Users\Dell\OpenBot\node20\node.exe`. Build succeeded cleanly in 4.7s across all 31 routes.
- **Status**: ✅ RESOLVED & VERIFIED

### Defect 3: Positional vs Object Parameter Passing in Media Usage Service
- **ID**: `DEF-4.4-03`
- **Severity**: Low
- **Location**: [`src/lib/cms/media.ts`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/lib/cms/media.ts#L260)
- **Description**: `recordMediaUsage` and `removeMediaUsage` functions accepted positional arguments `(mediaId, entityType, entityId, fieldName)`. Test script called them with an options object, resulting in `RangeError: Too few parameter values were provided`.
- **Remediation**: Corrected calling conventions in test script to supply proper positional parameters.
- **Status**: ✅ RESOLVED & VERIFIED

### Defect 4: Field Name Mapping for Public Contact Inquiries (Snake_case vs CamelCase)
- **ID**: `DEF-4.4-04`
- **Severity**: Medium
- **Location**: [`src/lib/cms/inquiries.ts`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/lib/cms/inquiries.ts#L33)
- **Description**: `createInquiry` expected `payload.fullName` (camelCase). Payloads sending `full_name` or `name` were rejected with `MISSING_REQUIRED_FIELDS`.
- **Remediation**: Updated input extractor in `createInquiry` to support both `fullName`, `full_name`, and `name`, as well as `serviceInterest`, `service_interest`, and `subject`.
- **Status**: ✅ RESOLVED & VERIFIED

### Defect 5: Unbound Status Variable in Inquiries PATCH Route
- **ID**: `DEF-4.4-05`
- **Severity**: Medium
- **Location**: [`src/app/api/admin/inquiries/[id]/route.ts`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/src/app/api/admin/inquiries/[id]/route.ts#L39)
- **Description**: `status` variable was evaluated without explicit extraction from `body`, causing `status` to be undefined during status transitions.
- **Remediation**: Explicitly assigned `const status = body?.status; const internalNotes = body?.internalNotes ?? body?.internal_notes;`. Re-tested and verified with HTTP 200 and database persistence.
- **Status**: ✅ RESOLVED & VERIFIED
