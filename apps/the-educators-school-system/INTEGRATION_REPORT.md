# Integration report — Project 1 + Project 2

Master: `primary-school-management` → `apps/the-educators-school-system` (P1)
Feature source: `primary-school-management-2` → `apps/school-management-system` (P2)

Neither original repository was changed. P1 was restored here **unchanged**: every file, route, role and table, with the schema checked field by field. P2 features were then added to it.

## Feature inventory & mapping
| Feature | P1 | P2 | Action |
|---|---|---|---|
| Dashboards (role-based), KPIs | ✓ | ✓ | Kept P1's version (the more detailed one) |
| Admissions + inquiries + bulk import | ✓ | ✓ | Kept P1's version |
| Students (records, profile, promotion, transfer) | ✓ | ✓ (+ promotion panel) | Kept P1's version (`promoteStudents` already in P1) |
| Staff, classes, sections, subjects, academic years, levels | ✓ | ✓ | Kept P1's version |
| Daily attendance, QR check-in | ✓ | ✓ | Kept P1's version |
| **Face & fingerprint attendance, staff check-in/out sheet** | – | ✓ | **Added** at `/biometrics` |
| **Biometric / barcode device register** | – | ✓ | **Added** at `/devices` |
| Health records, playground | ✓ | ✓ | Kept P1's version |
| Fees, vouchers, fee increment/decrement, family wallet | ✓ | ✓ | Kept P1's version |
| Salary & loans, expenses, stock & POS, transport, campuses | ✓ | ✓ | Kept P1's version |
| Exams, marks, tabulation, admit cards, mark sheets, grade scale | ✓ | ✓ | Kept P1's version |
| Homework diary, study materials, online classes, quizzes | ✓ | ✓ | Kept P1's version |
| Tasks/projects, groups, submissions, yearbook | ✓ | ✓ | Kept P1's version |
| Leave, complaints, public messages | ✓ | ✓ | Kept P1's version |
| ID cards & 6 certificate designs | ✓ | ✓ | Kept P1's version |
| Message centre (SMS/WhatsApp/Telegram/email/app), templates | ✓ | ✓ | Kept P1's version |
| EMIS export, reports PDF/Excel, notifications, notice board, audit log | ✓ | ✓ | Kept P1's version |
| Student portal, parent portal | ✓ | ✓ (single `/portal`) | Kept P1's version (separate portals) |
| **Website content management** | – | ✓ | **Added** at `/website` |
| **Automation settings** | – | ✓ | **Added** at `/automations` (stored settings, as in P2) |
| 6 languages incl. Arabic RTL | ✓ | ✓ | Same languages, P1's version |
| Roles (Super Admin, Director, Registrar, Teacher, Homeroom Teacher, Health, Report, EMIS, Accountant, Student, Parent) | ✓ | ✓ | Same set; P1's names used |

## Database changes
- All 46 P1 tables and their relationships were recreated exactly.
- New tables from P2: Attendance Devices, Website Content, Automation Tasks, Biometric Enrollments.
- Staff Attendance gained Attendance Key, Staff Name, Check In, Check Out and Method fields.
- P2 tables duplicating P1 entities under other names (staffMembers, examMarks, invoices, attendanceRecords, guardians, enrollments, etc.) were **not** created. Their features use P1's tables, so the system keeps one register of students, staff, marks and fees.

## Code changes
- Added: `lib/biometrics.functions.ts` (rewritten for P1 tables), `lib/face-recognition.ts`, routes `biometrics`, `devices`, `website`, `automations`.
- Modified: `lib/modules.ts`, `lib/records.functions.ts`, `components/RecordDialog.tsx`, `components/ModuleManager.tsx` (yes/no and date-time fields), `components/AppShell.tsx` (4 nav items).
- Dependency added: `@vladmandic/face-api`.

## Testing
Type checking, route tree and loaders pass. Feature-by-feature testing in the browser is still to do.

## Known gaps / external dependencies
- Face models load from a public CDN, so internet access is needed. Fingerprint scanning uses the device's built-in sensor (WebAuthn).
- Automation settings are stored but don't run on a schedule, which is the same as in P2.
- Outside messages (SMS/WhatsApp/Telegram/email) stay queued until a provider is connected, which is the same as in P1.
- P2's student-level guardians and enrollment-history tables were not carried over as separate entities.
- No data was migrated: the source projects' databases were not reachable from this workspace.

---

# Pass 2: Overlapping and partly built features (before → after)

For this pass I compared every server function in both projects, about 120 each, by what it actually does rather than by its name. Status key: **Complete / Basic / Partial / Missing / Advanced**.

## Integration matrix
| Feature | P1 before | P2 | Action | What P1 kept | What P1 gained |
|---|---|---|---|---|---|
| Student profile | Basic (details, fees, results) | Advanced (+ enrollment history, attendance, health tabs) | **Enhance P1** | Header, edit, admission form print, transfer/archive/delete, fee & results tabs | **Attendance** tab (recent days), **Enrollment history** tab, **Health** tab (Super Admin / Health Officer only) |
| Promotion / student moves | Partial (move section, graduate) | Complete (promote, repeat, transfer, archive with history) | **Complete P1** | Bulk promote dialog, graduate | **Repeat the year** option; every admission, promotion, repeat, transfer, archive, re-activation and section change is logged in the new *Student History* table |
| Leave management | Partial (approvers create and approve records) | Complete (self-service, cancel, review note, leave type) | **Complete P1** | Leave register, approver tabs, complaints and public messages | **My leave** tab for every staff member (apply, withdraw pending), **leave type**, **approve/reject with a note**, approvers notified |
| Fee invoices | Advanced (generate, pay, bulk pay, delete/restore, vouchers, family, transport, custom) | Complete (+ edit discount, late fee) | **Enhance P1** | All of it | **Discount & late fee** per invoice. The late fee is counted in balances everywhere: fees, dashboard, family accounts, bulk pay, parent portal, student profile and the voucher line |
| Admission inquiries | Basic (child, guardian, phone, class, notes, status) | Complete (+ email, source, inquiry date) | **Enhance P1** | Form, convert-to-admission, status flow | **Email** (validated), **Source**, **Inquiry date**, and a Source column |
| Audit log | Basic (text search) | Complete (module + date-range filters) | **Enhance P1** | Search | **Module filter** and **from/to date filter** |
| Study materials | Basic | Complete (+ type, scheduled time) | **Enhance P1** | All fields | **Material type**, **Scheduled for** |
| Face / fingerprint attendance, staff check-in/out | Missing | Complete | **Add** (pass 1) | – | `/biometrics` |
| Device register, website content, automation settings | Missing | Complete | **Add** (pass 1) | – | `/devices`, `/website`, `/automations` |
| Repeated-absence alerts | Complete (14-day window) | Complete (7-day window) | Preserve P1 | P1 alert | – (same capability) |
| QR attendance sessions | Complete (rotating code, absentees marked at close) | Complete | Preserve P1 | All | – |
| Health records + follow-ups | Complete (complete follow-up + schedule next) | Complete | Preserve P1 | All | – |
| Exams, marks, tabulation with positions, grade scale, admit cards, final mark sheets | Advanced | Complete (separate paper timetable) | Preserve P1 | All. Exam papers are already timetable entries of kind Exam/Test | – |
| Fee increment/decrement | Complete (class fees) | Complete (fee types) | Preserve P1 | All | – |
| Payroll & loans, POS, transport, campuses, wallet | Advanced | Complete | Preserve P1 | All | – |
| Tasks/projects, groups, submissions, yearbook, quizzes/online exams | Complete | Complete | Preserve P1 | All | – |
| Messaging centre, notices, notifications | Complete | Complete | Preserve P1 | All | – |
| EMIS validation/export/import | Advanced (adds import reconciliation) | Complete | Preserve P1 | All | – |
| Portals | Advanced (separate student and parent portals) | Complete (one combined portal) | Preserve P1 | Both portals | – |
| Dashboards, KPIs, reports | Advanced (per role, filters, PDF/Excel) | Complete | Preserve P1 | All | – |

## Database changes in this pass (additive only, nothing removed or renamed)
- Fee Invoices: **Late Fee**
- Leave Requests: **Leave Type**, **Review Note**, **Requested By**
- Admission Inquiries: **Email**, **Source**, **Inquiry Date**
- Study Materials: **Material Type**, **Scheduled For**
- New table **Student History** (event, date, from/to section, academic year, notes, recorded by, linked student)

## API compatibility
Every existing server function keeps its name and accepts the same input as before. The new inputs are optional with defaults: `promoteStudents.mode`, the `listAuditLogs` filters, and the inquiry `email/source/inquiryDate`. New functions: `updateInvoice`, `listMyLeave`, `requestMyLeave`, `cancelMyLeave`, `reviewLeave`, `listAuditEntities`.

## Verification
- Type check, route tree and loader checks pass.
- Not yet tested by clicking through in the browser. That still needs doing with real sign-ins for each role.

## Still different (documented, not merged)
- **Guardians as their own records** (P2) vs guardian fields on the student (P1). P1's parent portal matches by guardian email. A separate guardians table would mean changing the data model.
- **Homework diary by date range** (P2) vs per day (P1).
- **Exam status and weighting** (P2 Draft/Published, weight %) are not on P1 exams. P1 builds final results from its own final mark sheet.
- **Portal account status list** (P2) vs P1's *Users & Access* list of everyone who has signed in.

---

# Pass 3: Related modules with different designs (one module, several styles)

| Module | Project 1 | Project 2 | Unified result |
|---|---|---|---|
| ID cards | Classic front & back cards (React), logo + signer | 3 "designer" CR80 front & back styles with QR (Midnight Circuit, Crimson Wave, Emerald Leaf); portrait/landscape barcode student cards; staff cards | **ID Cards & Certificates → ID card printing** has a style switcher with all three: Classic (P1), Designer QR (P2), Portrait/Landscape barcode (P2). Student and staff, single or bulk (tick list), valid-till date, print/PDF |
| Certificates | 6 template-driven designs (wording from Certificate Templates) | 6 hand-made designer designs; formal leaving/character/date-of-birth certificates with numbering | **Certificates** has a style switcher: Template (P1), Designer (P2), Formal (P2). P2 designs are now **numbered** (e.g. SL-2026-0001) and carry a **QR verification code** |
| Certificate history & verification | Issued-to-portal list | Numbered via audit log | New **Issuance history** tab (search, revoke/restore) and a public **/verify/CODE** page |
| Timetable | List-based class / exam / test timetables | Day-column weekly board, print | New **Weekly view**: class-wise or teacher-wise, day-column (P2) or period-grid layout, **teacher and room clash detection**, print/PDF. P1 list tabs kept for editing |

Code: `lib/p2/designs.ts` and `lib/p2/templates.ts` (P2 templates copied unchanged), `components/cards/P2Designs.tsx`, `components/cards/IssuedHistory.tsx`, `lib/documents.functions.ts`, `routes/verify.$code.tsx`, `components/timetable/WeeklyTimetable.tsx`. Schema: Issued Certificates gained number, verification code, kind, design, recipient, status, issued-by.

Not yet consolidated in this pass (both projects' versions still work separately): report-card layouts, exam result approval, period-based attendance, receipt formats (P2's 3-copy voucher and receipt templates are in `lib/p2/templates.ts` but not yet offered on the fees page).
