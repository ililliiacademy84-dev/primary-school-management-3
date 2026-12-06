# Feature Expansion Plan: Student Portal, Smart Gate Access, Super Admin Controlled Authentication

Extension of **The Educators School System** (apps/the-educators-school-system). Nothing existing is removed or replaced.

## What already exists (reused, not duplicated)
- Roles: `Role` in src/lib/util.ts; guards `requireRole`, `requireStudent`, `audit`, `notify`, `accountBlock` in src/lib/access.server.ts.
- Platform email-code (OTP) sign-in: kept unchanged for every user.
- Student portal: src/routes/_app/portal/* (attendance, grades, exams, certificates, tasks, announcements).
- Tables: Students (studentEmail, status, photo, section, academicYear, guardianEmail/Phone), Student Attendance (date, status, markedBy, student, section), Attendance Devices, Account Controls, Audit Logs, Notifications, Issued Certificates.
- ID card designs (components/cards/IdCardDesign.tsx), QR scanner (components/portal/QrScanner.tsx).

## New database tables (additive only)
| Table | Key fields |
|---|---|
| Gate Locations | name, active, opensAt, closesAt, lateAfter, earlyExitBefore |
| Student Gate Codes | student (link), tokenHash, status (Active/Revoked/Expired), issuedAt, expiresAt |
| Gate Access Logs | student (link), gate (link), device (link Attendance Devices), direction (Entry/Exit), result (Valid/Invalid/Unknown/Inactive/Duplicate/Revoked), scannedAt, clientEventId (unique, offline dedupe), operatorEmail, late, earlyExit, correctedBy, correctionNote |
| Student Credentials | student (link, unique), email (unique), passwordHash, mustChange, tempExpiresAt, failedAttempts, lockedUntil, active |
| Password Reset Requests | identifier, student (link), status (Pending/Approved/Rejected/Completed), reviewedBy, reviewedAt, reason |
| Notification Preferences | event, enabled, channel |
Role additions: `Gate Officer`, `Gate Admin` appended to `Role`/`ROLES`.

## Module 1: Student portal additions
- New pages under portal/: profile, id-card (print + PDF via zitejs/pdf), timetable, fees, notifications, security (change password).
- All server functions use `requireStudent`; every query filters by the caller's own student id (no ids accepted from the browser).

## Module 2: Smart gate
- QR + Code128 barcode carry an opaque random token (32 bytes, base64url); only its SHA-256 hash is stored. No personal data encoded. Bulk generate, renew, revoke from cards page.
- /gate full-screen scanner (Gate Officer): webcam/phone via barcode-detector, USB scanner via keyboard-wedge input buffer. Colour-coded results for all 7 outcomes.
- Entry/exit: first valid scan of day = Entry, then alternates; duplicate window 60 s; per-gate hours.
- Offline: queue in IndexedDB with clientEventId + original timestamp; sync de-duplicates on clientEventId.
- /gate/dashboard (Gate Admin): today totals, inside now, exited, not arrived, invalid attempts, per-gate stats, filters, student history, CSV export, print report, corrections (audited).
- Attendance: first Entry creates a Present/Late Student Attendance row only when none exists for that day; never overwrites a manual mark.
- Guardian notifications via the email integration, per Notification Preferences.

## Module 3: Authentication
- OTP stays the default for all users. Students may additionally use email + password at /student-login.
- Hashing: PBKDF2-SHA256 (WebCrypto, 310k iterations, per-user salt); Argon2/bcrypt native modules do not run on Workers.
- Successful password login issues a signed session (HMAC secret ZITE_STUDENT_SESSION_SECRET, HttpOnly, Secure, SameSite=Lax cookie, 8 h).
- Lockout: 5 failures -> 15 min lock; every attempt audited; suspicious-attempt notifications to Super Admin.
- Forgot password: generic response always; creates Pending request. Super Admin page /accounts/students: list/search, approve/reject, generate temp password (shown once, only hash stored, 24 h expiry), revoke, force change, lock/unlock, history. mustChange forces /portal/security before any other portal page.

## Testing checklist
Existing OTP login, role redirects (students never reach admin), password login + lockout, reset flow end-to-end, temp expiry, code generation/revocation, webcam + USB scan, entry/exit/duplicate/invalid, offline sync dedupe, attendance non-overwrite, guardian emails, audit trail.

## Next step
Import this workspace into Zite (Import -> Existing Zite) so the tables can be created and the code compiled and tested against the real database; implementation then lands on this branch module by module.
