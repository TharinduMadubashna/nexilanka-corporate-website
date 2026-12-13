# Sprint 4.4 API & Database Test Report

- **Company**: Nexilanka International (Pvt) Ltd
- **Environment**: Development (`http://localhost:3001`), Database (`data/nexilanka_cms.db`)
- **Status**: ALL 29 AUTOMATED TESTS PASSED (100%)
- **Date**: 2026-11-16
- **Test Suite**: [`scripts/test-sprint-4.4.ts`](file:///C:/Users/Dell/OpenBot/Shared/nexilanka-corporate-website-dev/scripts/test-sprint-4.4.ts)

---

## 1. Test Execution Summary

The Sprint 4.4 test suite was executed against the running dev server on port 3001 and local SQLite database:
- **Total Tests**: 29
- **Passed**: 29
- **Failed**: 0
- **Duration**: ~4.2 seconds
- **Database Engine**: Better-SQLite3 with Write-Ahead Logging (WAL) and `IMMEDIATE` transaction safety

---

## 2. Granular Group Breakdown

### Group 1: Media Upload Security & Validation
1. `1.1 Unauthenticated media upload rejected with 401`: PASS
2. `1.2 Media upload with invalid CSRF token rejected with 403`: PASS
3. `1.3 File with spoofed extension and invalid magic bytes rejected with 415`: PASS
4. `1.4 Oversized file (> 5MB) rejected with 400 FILE_TOO_LARGE`: PASS
5. `1.5 Valid PNG upload returns 201 with media record`: PASS
6. `1.5.1 Uploaded PNG verified to exist physically in public/uploads/`: PASS
7. `1.6 Valid JPEG upload returns 201 with dimensions`: PASS
8. `1.7 Valid WebP upload returns 201 with proper MIME`: PASS
9. `1.8 Path traversal in filename neutralized to safe UUID filename`: PASS

### Group 2: Media Library Retrieval, Metadata & Usage Integrity
10. `2.1 GET /api/admin/media lists media assets filtered by mime`: PASS
11. `2.2 GET /api/admin/media/[id] retrieves exact asset details`: PASS
12. `2.3 PATCH /api/admin/media/[id] updates alt text successfully`: PASS
13. `2.4 Deletion blocked with 409 MEDIA_IN_USE when referenced by content`: PASS
14. `2.4.1 Protected media file remains physically on disk`: PASS
15. `2.5 Deletion succeeds with 200 after all references are removed`: PASS
16. `2.5.1 Media file successfully deleted from physical disk storage`: PASS

### Group 3: Public Contact Inquiry API & Validation
17. `3.1 Missing required contact fields rejected with 400`: PASS
18. `3.2 Malformed email address rejected with 400 INVALID_EMAIL`: PASS
19. `3.3 Honeypot bot submission intercepted gracefully`: PASS
20. `3.4 Valid contact inquiry submission returns 201 and persists record`: PASS
21. `3.4.1 SQLite database row verified with status "new"`: PASS
22. `3.5 Repeated rapid contact submissions trigger 429 Too Many Requests rate limit`: PASS

### Group 4: Admin Inquiries API, Workflow & RBAC
23. `4.1 Unauthenticated request to /api/admin/inquiries rejected with 401`: PASS
24. `4.2 GET /api/admin/inquiries returns inquiries and metrics overview`: PASS
25. `4.3 GET /api/admin/inquiries/[id] returns inquiry detail`: PASS
26. `4.4 PATCH updates inquiry status to in_review with internal notes`: PASS
27. `4.5 RBAC: Editor role forbidden (403) from deleting contact inquiries`: PASS
28. `4.6 RBAC: Super Admin successfully deletes inquiry (200)`: PASS
29. `4.6.1 Inquiry row permanently deleted from database`: PASS

---

## 3. Database Persistence & OCC Integrity

- Both `media_files` and `contact_inquiries` tables operate with complete transaction isolation via `runImmediateTransaction`.
- Admin audit logs were verified to record every mutation with actor user ID, entity type, entity ID, metadata JSON, and client IP address.
