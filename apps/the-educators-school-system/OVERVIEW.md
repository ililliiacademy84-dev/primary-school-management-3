# The Educators — School Management System

A management system for running a primary school day to day. It's for the school office (Super Admin), the accountant and the teachers, who all sign in with an emailed code.

- **Super Admin**: the full dashboard (money, attendance, class summary), admissions, students, staff, classes and subjects, attendance, fees, expenses, exams, diary, noticeboard and settings.
- **Accountant**: admissions, students, fees and vouchers, and expenses.
- **Teacher**: their own dashboard. They can mark attendance for their own section, enter marks for their own subjects, and add homework diary entries.

Only people on the Staff list can get in. While the Staff list has no Super Admin, the first person to sign in becomes one.

The design follows the school's reference screenshots: a navy sidebar, colourful stat tiles and quick-action buttons. Money is shown in KES.

## Student support expansion
The system now also covers the wider student support work of a primary school: educational levels (PPS, Daycare, KG, Grades 1–4, Grades 5–8), academic years, teacher records, health monitoring for health staff (with an audit trail), playground scheduling, live KPIs, reports with PDF and Excel export, an EMIS data-exchange prototype (file-based, not connected to the official API), in-app notifications, and six interface languages. New roles: School Director, Registrar, Health Officer, Report Officer and EMIS Officer. See README.md for the role matrix and testing checklist.

## Full feature-list expansion
Added from the school's feature list: timetables (class, exam, test), admit cards and mark sheets (per exam or final), leave management, parent complaints and public messages, salary and loan management, family fee calculator, family wallet/credit, bulk payment, custom and transport fees, ID cards and certificates, study materials, online class links and quizzes, stock and point of sale, transport routes, multiple campuses, and a messaging centre for SMS, WhatsApp, Telegram, email and in-app notifications. Outside messages are queued until the school connects a provider.

## Student Portal
Students whose email is saved on their student record can sign in to their own portal: profile and exam results, announcements, their group, tasks and project submissions, grade breakdown, online exams, attendance (QR check-in + calendar), class yearbook and certificates. Teachers manage tasks, projects, groups, grading and live QR attendance under "Tasks, Projects & QR Attendance".

## Roles & portals
Staff roles (Super Administrator, School Director, Record Officer/Registrar, Teacher, Homeroom Teacher, Health Officer, Report Officer, EMIS Officer, Accountant) each get their own dashboard and menu. Students use the Student Portal; parents (matched by "Parent portal email" on a student) use the Parent Portal. Sign-in is by emailed one-time code. Super Admins see everyone under Users & Access.

## Top bar, quick actions & print designs
Every staff page has the colourful quick-action strip (filtered by role) and top-bar counters for new inquiries, pending leave, open complaints and active notices, plus the campus badge. ID cards print front and back with a verification QR code; certificates come in six professionally designed styles (Crimson, Emerald Greek-key, Navy & Gold, Blue Ribbon, Gold Filigree, Bold Geometric) using the school's uploaded logo and signer.

## Merged from the second school system
This app is now the single, unified system. It also includes what only the second school system ("school-management-system") had: face and fingerprint attendance (a kiosk, enrolment, and a daily staff check-in/check-out sheet), a register of biometric and barcode devices, website content management, and automation settings. Everything else in the second system was already covered here and stays as it was.
