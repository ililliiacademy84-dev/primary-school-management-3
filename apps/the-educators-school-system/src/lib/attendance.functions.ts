import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ADMIN, ATTEND, notify } from './access.server';
import { one } from './util';

const status = z.enum(['Present', 'Absent', 'Leave', 'Late']);
export type AttStatus = z.infer<typeof status>;

async function assertSection(user: { id: string; email: string }, sectionId: string) {
  const me = await requireRole(user, ATTEND);
  if (['Teacher', 'Homeroom Teacher'].includes(me.role ?? '')) {
    const sec = await zite.sections.findOne({ id: sectionId });
    if (one(sec?.classTeacher) !== me.id) throw new ZiteError('FORBIDDEN', 'You can only mark attendance for your own section.');
  }
}

export const getSectionAttendance = signedInFn({ method: 'GET', description: "A section's students and their attendance for a day" })
  .validator(z.object({ sectionId: z.string(), date: z.string() }))
  .handler(async ({ data, context }) => {
    await assertSection(context.user, data.sectionId);
    const [students, att] = await Promise.all([
      zite.students.findAll({ filters: { section: data.sectionId, status: 'Active' }, limit: 500, sort: [{ field: 'fullName', direction: 'asc' }] }),
      zite.studentAttendance.findAll({ filters: { section: data.sectionId, date: data.date }, limit: 1000 }),
    ]);
    const byStudent = new Map(att.records.map(a => [one(a.student), a.status as AttStatus]));
    return students.records.map(s => ({ id: s.id, name: s.fullName ?? '', admissionNumber: s.admissionNumber ?? 0, status: byStudent.get(s.id) ?? null }));
  });

export const saveSectionAttendance = signedInFn({ method: 'POST', description: "Saves a section's attendance for a day, replacing earlier marks" })
  .validator(z.object({ sectionId: z.string(), date: z.string(), marks: z.array(z.object({ studentId: z.string(), status })) }))
  .handler(async ({ data, context }) => {
    await assertSection(context.user, data.sectionId);
    const existing = await zite.studentAttendance.findAll({ filters: { section: data.sectionId, date: data.date }, limit: 1000 });
    const byStudent = new Map(existing.records.map(a => [one(a.student), a]));
    const creates = data.marks.filter(m => !byStudent.has(m.studentId));
    await Promise.all(
      data.marks
        .filter(m => byStudent.has(m.studentId) && byStudent.get(m.studentId)!.status !== m.status)
        .map(m => zite.studentAttendance.update({ id: byStudent.get(m.studentId)!.id, record: { status: m.status } })),
    );
    for (let i = 0; i < creates.length; i += 100)
      await zite.studentAttendance.bulkCreate({
        records: creates.slice(i, i + 100).map(m => ({ date: data.date, student: m.studentId, section: data.sectionId, status: m.status })),
      });
    await flagRepeatedAbsences(data.marks.filter(m => m.status === 'Absent').map(m => m.studentId), data.date);
  });

/** Three or more absences in the last 14 days raise a notification for the office and the class teacher. */
async function flagRepeatedAbsences(ids: string[], date: string) {
  if (!ids.length) return;
  const { rows } = await zite.sql({
    query: `SELECT s.id, s."fullName", COUNT(*) AS n FROM "StudentAttendance" a
      JOIN "StudentAttendanceStudents" l ON l."studentAttendanceId" = a.id JOIN "Students" s ON s.id = l."studentsId"
      WHERE a."status" = 'Absent' AND a."date" > ($2::date - INTERVAL '14 days') AND a."date" <= $2::date AND s.id::text = ANY($1::text[])
      GROUP BY 1, 2 HAVING COUNT(*) >= 3`,
    params: [ids, date],
  });
  await Promise.all(rows.map(r => notify({
    title: 'Repeated absence', message: `${r.fullName} has been absent ${r.n} times in the last 14 days.`,
    category: 'Attendance', roles: ['Super Admin', 'School Director', 'Registrar', 'Teacher'], link: `/students/${r.id}`,
  })));
}

export const getStaffAttendance = signedInFn({ method: 'GET', description: 'All staff and their attendance for a day' })
  .validator(z.object({ date: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const [staff, att] = await Promise.all([
      zite.staff.findAll({ filters: { active: true }, limit: 500 }),
      zite.staffAttendance.findAll({ filters: { date: data.date }, limit: 1000 }),
    ]);
    const map = new Map(att.records.map(a => [one(a.staffMember), a.status as AttStatus]));
    return staff.records.map(s => ({ id: s.id, name: s.fullName ?? '', role: s.role ?? '', status: map.get(s.id) ?? null }));
  });

export const saveStaffAttendance = signedInFn({ method: 'POST', description: "Saves staff attendance for a day, replacing earlier marks" })
  .validator(z.object({ date: z.string(), marks: z.array(z.object({ staffId: z.string(), status })) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const existing = await zite.staffAttendance.findAll({ filters: { date: data.date }, limit: 1000 });
    const map = new Map(existing.records.map(a => [one(a.staffMember), a]));
    await Promise.all(
      data.marks.filter(m => map.has(m.staffId)).map(m => zite.staffAttendance.update({ id: map.get(m.staffId)!.id, record: { status: m.status } })),
    );
    const creates = data.marks.filter(m => !map.has(m.staffId));
    if (creates.length)
      await zite.staffAttendance.bulkCreate({ records: creates.map(m => ({ date: data.date, staffMember: m.staffId, status: m.status })) });
  });

export const getMonthlyReport = signedInFn({ method: 'GET', description: 'Day-by-day attendance of a section for one month' })
  .validator(z.object({ sectionId: z.string(), month: z.string().regex(/^\d{4}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    await assertSection(context.user, data.sectionId);
    const start = `${data.month}-01`;
    const [students, att] = await Promise.all([
      zite.students.findAll({ filters: { section: data.sectionId, status: 'Active' }, limit: 500, sort: [{ field: 'fullName', direction: 'asc' }] }),
      zite.sql({
        query: `SELECT l."studentsId" AS sid, EXTRACT(DAY FROM a."date")::int AS d, a."status" FROM "StudentAttendance" a
          JOIN "StudentAttendanceStudents" l ON l."studentAttendanceId"=a.id JOIN "SectionsStudentAttendance" sl ON sl."studentAttendanceId"=a.id
          WHERE sl."sectionsId"=$1 AND a."date" >= $2::date AND a."date" < ($2::date + interval '1 month')`,
        params: [data.sectionId, start],
      }),
    ]);
    const grid = new Map<string, Record<number, string>>();
    for (const r of att.rows) {
      const k = String(r.sid);
      if (!grid.has(k)) grid.set(k, {});
      grid.get(k)![Number(r.d)] = String(r.status);
    }
    const [y, m] = data.month.split('-').map(Number);
    return {
      days: new Date(y, m, 0).getDate(),
      rows: students.records.map(s => ({ id: s.id, name: s.fullName ?? '', admissionNumber: s.admissionNumber ?? 0, days: grid.get(s.id) ?? {} })),
    };
  });
