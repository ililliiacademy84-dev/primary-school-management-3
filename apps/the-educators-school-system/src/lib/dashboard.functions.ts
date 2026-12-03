import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, OFFICE, ALL } from './access.server';
import { one, todayIso } from './util';

const n = (v: unknown) => Number(v ?? 0);

export const getAdminDashboard = signedInFn({ method: 'GET', description: 'Money, attendance and class figures for the admin dashboard' }).handler(
  async ({ context }) => {
    await requireRole(context.user, OFFICE);
    const today = todayIso();
    const month = today.slice(0, 7) + '-01';
    const year = today.slice(0, 4) + '-01-01';
    const p = [today, month, year];
    const [dues, income, expense, chart, latest, staffAtt, people, classRows] = await Promise.all([
      zite.sql({
        query: `WITH paid AS (SELECT l."feeInvoicesId" AS iid, SUM(p."amount") AS amt FROM "FeeInvoicesPayments" l JOIN "Payments" p ON p.id = l."paymentsId" GROUP BY 1)
          SELECT COUNT(*) AS cnt, COALESCE(SUM(COALESCE(i."amount",0) - COALESCE(i."discount",0) + COALESCE(i."lateFee",0) - COALESCE(paid.amt,0)),0) AS due
          FROM "FeeInvoices" i LEFT JOIN paid ON paid.iid = i.id WHERE i."status" IN ('Unpaid','Partial')`,
      }),
      zite.sql({
        query: `SELECT COALESCE(SUM("amount") FILTER (WHERE "paymentDate"::date = $1::date),0) AS d,
          COALESCE(SUM("amount") FILTER (WHERE "paymentDate" >= $2::date),0) AS m,
          COALESCE(SUM("amount") FILTER (WHERE "paymentDate" >= $3::date),0) AS y FROM "Payments"`,
        params: p,
      }),
      zite.sql({
        query: `SELECT COALESCE(SUM("amount") FILTER (WHERE "expenseDate"::date = $1::date),0) AS d,
          COALESCE(SUM("amount") FILTER (WHERE "expenseDate" >= $2::date),0) AS m,
          COALESCE(SUM("amount") FILTER (WHERE "expenseDate" >= $3::date),0) AS y FROM "Expenses"`,
        params: p,
      }),
      zite.sql({
        query: `SELECT m.mo, COALESCE(i.amt,0) AS income, COALESCE(e.amt,0) AS expense FROM generate_series(1,12) m(mo)
          LEFT JOIN (SELECT EXTRACT(MONTH FROM "paymentDate")::int AS mo, SUM("amount") AS amt FROM "Payments" WHERE "paymentDate" >= $1::date AND "paymentDate" < ($1::date + interval '1 year') GROUP BY 1) i ON i.mo = m.mo
          LEFT JOIN (SELECT EXTRACT(MONTH FROM "expenseDate")::int AS mo, SUM("amount") AS amt FROM "Expenses" WHERE "expenseDate" >= $1::date AND "expenseDate" < ($1::date + interval '1 year') GROUP BY 1) e ON e.mo = m.mo ORDER BY m.mo`,
        params: [year],
      }),
      zite.students.findAll({ limit: 6, sort: [{ field: 'admissionDate', direction: 'desc' }] }),
      zite.sql({
        query: `SELECT "status", COUNT(*) AS c FROM "StaffAttendance" WHERE "date"::date = $1::date GROUP BY 1`,
        params: [today],
      }),
      zite.sql({
        query: `SELECT
          (SELECT COUNT(*) FROM "Students" WHERE "status"='Active') AS students,
          (SELECT COUNT(*) FROM "Students" WHERE "status"='Active' AND "gender"='Male') AS boys,
          (SELECT COUNT(*) FROM "Students" WHERE "status"='Active' AND "gender"='Female') AS girls,
          (SELECT COUNT(DISTINCT "familyCode") FROM "Students" WHERE "status"='Active') AS families,
          (SELECT COUNT(*) FROM "Staff" WHERE "active" IS NOT FALSE) AS staff,
          (SELECT COUNT(*) FROM "Staff" WHERE "active" IS NOT FALSE AND "gender"='Male') AS smale,
          (SELECT COUNT(*) FROM "Staff" WHERE "active" IS NOT FALSE AND "gender"='Female') AS sfemale,
          (SELECT COUNT(*) FROM "StudentAttendance" WHERE "date"::date = $1::date AND "status" IN ('Present','Late')) AS present`,
        params: [today],
      }),
      zite.sql({
        query: `WITH st AS (SELECT s.id, cs."classesId" AS cid FROM "Students" s JOIN "SectionsStudents" ss ON ss."studentsId"=s.id JOIN "ClassesSections" cs ON cs."sectionsId"=ss."sectionsId" WHERE s."status"='Active'),
          att AS (SELECT st.cid, a."status", COUNT(*) AS c FROM "StudentAttendance" a JOIN "StudentAttendanceStudents" l ON l."studentAttendanceId"=a.id JOIN st ON st.id=l."studentsId" WHERE a."date"::date=$1::date GROUP BY 1,2),
          inv AS (SELECT st.cid, i.id, COALESCE(i."amount",0)-COALESCE(i."discount",0)+COALESCE(i."lateFee",0) AS net FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" l ON l."feeInvoicesId"=i.id JOIN st ON st.id=l."studentsId" WHERE i."feeMonth" >= $2::date AND i."status" <> 'Deleted'),
          pay AS (SELECT inv.cid, SUM(p."amount") AS amt FROM inv JOIN "FeeInvoicesPayments" l ON l."feeInvoicesId"=inv.id JOIN "Payments" p ON p.id=l."paymentsId" GROUP BY 1)
          SELECT c.id, c."className" AS name,
            COALESCE((SELECT c2 FROM (SELECT SUM(c) AS c2 FROM att WHERE att.cid=c.id AND att."status" IN ('Present','Late')) x),0) AS present,
            COALESCE((SELECT SUM(c) FROM att WHERE att.cid=c.id AND att."status"='Absent'),0) AS absent,
            COALESCE((SELECT SUM(c) FROM att WHERE att.cid=c.id AND att."status"='Leave'),0) AS leave,
            COALESCE((SELECT SUM(net) FROM inv WHERE inv.cid=c.id),0) AS expected,
            COALESCE((SELECT amt FROM pay WHERE pay.cid=c.id),0) AS paid
          FROM "Classes" c ORDER BY c."order"`,
        params: [today, month],
      }),
    ]);
    const att = Object.fromEntries(staffAtt.rows.map(r => [String(r.status), n(r.c)]));
    const pp = people.rows[0] ?? {};
    const inc = income.rows[0] ?? {};
    const exp = expense.rows[0] ?? {};
    return {
      unpaidCount: n(dues.rows[0]?.cnt),
      unpaidAmount: n(dues.rows[0]?.due),
      income: { today: n(inc.d), month: n(inc.m), year: n(inc.y) },
      expense: { today: n(exp.d), month: n(exp.m), year: n(exp.y) },
      chart: chart.rows.map(r => ({ month: n(r.mo), income: n(r.income), expense: n(r.expense) })),
      latest: latest.records.map(s => ({ id: s.id, name: s.fullName ?? '', date: s.admissionDate ?? null, photo: s.photo?.[0]?.url ?? null })),
      staffAttendance: { present: (att.Present ?? 0) + (att.Late ?? 0), absent: att.Absent ?? 0, leave: att.Leave ?? 0 },
      people: {
        students: n(pp.students), boys: n(pp.boys), girls: n(pp.girls), families: n(pp.families),
        staff: n(pp.staff), staffMale: n(pp.smale), staffFemale: n(pp.sfemale), presentToday: n(pp.present),
      },
      classes: classRows.rows.map(r => ({
        id: String(r.id), name: String(r.name ?? ''), present: n(r.present), absent: n(r.absent), leave: n(r.leave),
        expected: n(r.expected), paid: n(r.paid),
      })),
    };
  },
);

export const getTeacherDashboard = signedInFn({ method: 'GET', description: "A teacher's own sections, today's attendance, diary and notices" }).handler(
  async ({ context }) => {
    const me = await requireRole(context.user, ALL);
    const today = todayIso();
    const [sections, subjects, diary, notices] = await Promise.all([
      zite.sections.findAll({ filters: { classTeacher: me.id }, limit: 50 }),
      zite.subjects.findAll({ filters: { teacher: me.id }, limit: 200 }),
      zite.homeworkDiary.findAll({ filters: { diaryDate: today }, limit: 200 }),
      zite.notices.findAll({ limit: 50, sort: [{ field: 'postedAt', direction: 'desc' }] }),
    ]);
    const secIds = sections.records.map(s => s.id);
    const [students, att] = await Promise.all([
      zite.students.findAll({ filters: { section: { in: secIds }, status: 'Active' }, limit: 1000 }),
      zite.studentAttendance.findAll({ filters: { date: today, section: { in: secIds } }, limit: 1000 }),
    ]);
    const subIds = new Set(subjects.records.map(s => s.id));
    const secSet = new Set(secIds);
    return {
      name: me.fullName ?? '',
      sectionIds: secIds,
      subjectIds: [...subIds],
      studentCount: students.records.length,
      presentToday: att.records.filter(a => a.status === 'Present' || a.status === 'Late').length,
      markedToday: att.records.length > 0,
      diary: diary.records
        .filter(d => subIds.has(one(d.subject) ?? '') || secSet.has(one(d.section) ?? ''))
        .map(d => ({ id: d.id, task: d.task ?? '', sectionId: one(d.section) ?? '', subjectId: one(d.subject) ?? '' })),
      notices: notices.records
        .filter(x => !x.expiresOn || x.expiresOn.slice(0, 10) >= today)
        .slice(0, 6)
        .map(x => ({ id: x.id, title: x.title ?? '', audience: x.audience ?? '', postedAt: x.postedAt ?? null })),
    };
  },
);
