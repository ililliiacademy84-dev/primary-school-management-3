# Primary School Management and Student Support System

A web-based school management platform for primary schools: students, teachers, educational levels and classes, attendance, health monitoring, playground activities, EMIS data exchange, reports, notifications, fees, exams and noticeboard.

## Technology

| Layer | Used here |
|---|---|
| Frontend | React 19 + TypeScript, TanStack Router/Query, Tailwind CSS, shadcn/ui, Lucide icons |
| Charts | Recharts |
| Validation | Zod (client and server) |
| Exports | jsPDF + jspdf-autotable (PDF), ExcelJS (Excel), CSV |
| Languages | i18next / react-i18next: English, Afaan Oromoo, Amharic, Somali, Tigrinya and Arabic (right-to-left) |
| Backend | Zite server functions (TypeScript on Cloudflare Workers) |
| Database | Zite Database (PostgreSQL) |
| Auth | Zite Auth: emailed one-time sign-in codes and secure sessions |

> The brief asked for Supabase. The app runs on Zite, which gives the same building blocks: a managed PostgreSQL database, authentication, server-side access control and file storage. No service keys ever reach the browser.

## Roles and access

Each staff member's **Role** in the Staff table decides what they can open. Every server function checks the role again (`requireRole` in `src/lib/access.server.ts`), so hiding a menu item is never the only protection.

| Module | Super Admin | Director | Registrar | Accountant | Teacher | Health Officer | Report Officer | EMIS Officer |
|---|---|---|---|---|---|---|---|---|
| Finance dashboard | ✓ | | | ✓ | | | | |
| School KPIs | ✓ | ✓ | ✓ | ✓ | | ✓ | ✓ | ✓ |
| Admissions / student edits | ✓ | ✓ | ✓ | ✓ | | | | |
| Students (view) | ✓ | ✓ | ✓ | ✓ | own classes | ✓ | ✓ | ✓ |
| Teachers & staff, classes, settings, audit log | ✓ | | | | | | | |
| Attendance | ✓ | ✓ | ✓ | | own section | | | |
| Health records (sensitive) | ✓ | | | | | ✓ | | |
| Playground | ✓ | ✓ | | | own activities | ✓ | | |
| Fees, expenses | ✓ | | | ✓ | | | | |
| Exams, homework diary | ✓ | | | | own subjects | | | |
| Reports | ✓ | ✓ | ✓ | | | | ✓ | ✓ |
| EMIS | ✓ | ✓ | | | | | | ✓ |

The first person to sign in becomes Super Admin. Anyone whose email isn't in the Staff table sees a "Not registered" screen. Sign-in uses one-time email codes, so there are no passwords to reset.

## Data model

Tables (Zite Database, PostgreSQL). Relationships are linked-record fields with their own join tables.

| Brief's table | Implemented as |
|---|---|
| users, roles, user_roles | Platform users + `Staff` (role, active flag) |
| students, parents | `Students` (guardian, phone, emergency contact, address, academic year, status) |
| teachers | `Staff` (staff ID, qualification, specialization, employment date and status, assigned levels) |
| educational_levels, grades, classes | `Classes` (grade + educational level: PPS, Daycare, KG, Grades 1-4, Grades 5-8) → `Sections` (capacity, classroom, class teacher) → `Subjects` |
| academic_years, enrollments | `Academic Years` + student's section, enrollment date and academic year |
| attendance | `Student Attendance`, `Staff Attendance` (one row per student per date; saving again updates it) |
| health_records, health_followups | `Health Records` (type, severity, status, action taken, follow-up date and done flag) |
| playground_schedules, playground_records | `Playground Schedules` (time slot, section, supervisor, status, participants, incident notes) |
| notifications | `Notifications` (category, target roles, read-by users) |
| emis_sync_logs | `EMIS Sync Logs` |
| audit_logs | `Audit Logs` |
| (existing) | Fee Types, Fee Invoices, Payments, Expenses, Exams, Marks, Grade Scale, Homework Diary, Notices, School Settings |

Schema changes are applied and versioned by the platform. You can open every table in the Zite database view. Rules that live in server code:

- No duplicate attendance per student and date (existing marks are updated)
- No overlapping playground bookings
- A section can't go over its capacity without it showing in red
- A class that still has students can't be deleted
- Zod validates every input

## Notifications

- New student admitted or imported
- 3 or more absences in 14 days
- Health follow-up due, and new high-severity health cases
- New or changed playground schedule, and playground incidents
- Announcements from the Super Admin or Director to chosen roles

The bell in the top bar refreshes every minute.

## EMIS

The app is **not** connected to an official EMIS API, because no credentials or documentation were provided, and the screen says so. The demonstration covers:

1. Data validation (missing gender, birth dates, levels, teacher IDs…)
2. An Excel export (School, Enrollment, Teachers and Students sheets) and a CSV export
3. A CSV import that matches Student IDs and names against school records

Every run goes in the sync history with an error log. A real API connection can be added later as a server function using the same dataset (`getEmisDataset`).

## Security

- Every server function checks the user's role, and teachers are limited to their own records
- Health records are open only to health staff. Each view, change and deletion is written to the audit log.
- Student records, staff changes, academic years, reports and EMIS runs are logged too
- Uploads use the platform's secure storage. Profile photos must be images.
- Database backups: point-in-time restore is available from the Zite database Backups dialog

## Installation and deployment

1. Open the workspace in Zite. Dependencies install automatically (`i18next`, `react-i18next`, `jspdf`, `jspdf-autotable` and `exceljs` are listed in `package.json`).
2. Use the editor preview to try it out. Sign in with your email to become Super Admin.
3. In **Settings**, set the school name, the full name of “PPS” and the academic years.
4. Add staff under **Teachers & Staff** and give each one a role.
5. Click **Publish** in the editor to deploy. The app goes live on its Zite URL, or a custom domain from App settings.

## Testing checklist

- [ ] Sign in as each role; confirm the menu and server access match the table above (open a forbidden URL directly: you should get an error).
- [ ] Admit a student, then check the notification and the audit log entry.
- [ ] Mark the same section twice on one day. There should still be one record per student.
- [ ] Mark a student absent 3 days in a row and check the "Repeated absence" notification.
- [ ] Add a health record with a past follow-up date. The Health Officer should get a reminder, and "Mark done" should clear it.
- [ ] Book two overlapping playground slots. The second should be refused.
- [ ] Generate each report, export it to PDF and Excel, and print it.
- [ ] Run EMIS validation, export, and import the exported CSV back (no mismatches expected).
- [ ] Switch to each language, including Arabic (right-to-left), and reload: the choice should stay.

## Language coverage

Navigation, the top bar, dashboard KPIs, the new modules (health, playground, EMIS, reports, notifications, profile, settings) and common buttons and messages are translated into all six languages. Older screens (fees, exams, admissions forms) are still mostly in English. Their text can be moved into `src/i18n.ts` the same way.
