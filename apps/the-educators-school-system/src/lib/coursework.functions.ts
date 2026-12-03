import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { audit, requireRole, ACADEMIC } from './access.server';
import { codeFor, WINDOW_MS } from './portal.server';
import { one, todayIso } from './util';

const has = (v: string | string[] | null | undefined, id: string | null) => !!id && [v ?? []].flat().includes(id);

export const listSubmissions = signedInFn({ method: 'GET', description: 'Student submissions for tasks and projects, for grading' }).handler(async ({ context }) => {
  await requireRole(context.user, ACADEMIC);
  const [subs, as, students] = await Promise.all([
    zite.submissions.findAll({ limit: 2000, sort: [{ field: 'submittedAt', direction: 'desc' }] }),
    zite.assignments.findAll({ limit: 2000 }),
    zite.students.findAll({ limit: 3000 }),
  ]);
  return subs.records.map(s => {
    const a = as.records.find(x => has(s.assignment, x.id));
    const st = students.records.find(x => has(s.student, x.id));
    return {
      id: s.id, assignment: a?.title ?? '—', kind: a?.kind ?? 'Task', maxScore: a?.maxScore ?? 100, student: st?.fullName ?? '—', admissionNumber: st?.admissionNumber ?? 0,
      title: s.submissionTitle ?? '', answer: s.answer ?? '', link: s.link ?? '', files: (s.files ?? []).map(f => ({ url: f.url, name: f.filename ?? 'File' })),
      status: s.status ?? 'Submitted', score: s.score ?? null, grade: s.grade ?? '', feedback: s.feedback ?? '', submittedAt: s.submittedAt ?? null,
    };
  });
});

export const gradeSubmission = signedInFn({ method: 'POST', description: 'Accepts, grades or returns a student submission' })
  .validator(z.object({ id: z.string(), status: z.enum(['Submitted', 'Accepted', 'Graded', 'Returned']), score: z.number().min(0).nullable(), grade: z.string().max(20), feedback: z.string().max(5000) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ACADEMIC);
    await zite.submissions.update({ id: data.id, record: { status: data.status, score: data.score, grade: data.grade || null, feedback: data.feedback || null } });
    await audit(context.user, 'grade', 'Submissions', data.id, data.status);
  });

export const listGroupMembers = signedInFn({ method: 'GET', description: 'Active students with the group each belongs to' }).handler(async ({ context }) => {
  await requireRole(context.user, ACADEMIC);
  const { rows } = await zite.sql({
    query: `SELECT s.id, s."fullName", s."admissionNumber", c."className", sec."sectionName"
      FROM "Students" s
      LEFT JOIN "SectionsStudents" ss ON ss."studentsId" = s.id
      LEFT JOIN "Sections" sec ON sec.id = ss."sectionsId"
      LEFT JOIN "ClassesSections" cs ON cs."sectionsId" = sec.id
      LEFT JOIN "Classes" c ON c.id = cs."classesId"
      WHERE s."status" = 'Active' ORDER BY s."fullName" LIMIT 3000`,
  });
  const { records } = await zite.students.findAll({ limit: 3000 });
  const groupOf = new Map(records.map(r => [r.id, one(r.studentGroup) ?? null]));
  return rows.map(r => ({ id: String(r.id), name: String(r.fullName ?? ''), admissionNumber: Number(r.admissionNumber ?? 0), className: String(r.className ?? ''), section: String(r.sectionName ?? ''), groupId: groupOf.get(String(r.id)) ?? null }));
});

export const setGroupMembers = signedInFn({ method: 'POST', description: 'Sets which students belong to a group' })
  .validator(z.object({ groupId: z.string(), add: z.array(z.string()).max(500), remove: z.array(z.string()).max(500) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ACADEMIC);
    await Promise.all([
      ...data.add.map(id => zite.students.update({ id, record: { studentGroup: [data.groupId] } })),
      ...data.remove.map(id => zite.students.update({ id, record: { studentGroup: [] } })),
    ]);
  });

export const listAttendanceSessions = signedInFn({ method: 'GET', description: 'Recent QR attendance sessions' }).handler(async ({ context }) => {
  await requireRole(context.user, ACADEMIC);
  const [{ records }, classes] = await Promise.all([zite.attendanceSessions.findAll({ limit: 50, sort: [{ field: 'opensAt', direction: 'desc' }] }), zite.classes.findAll({ limit: 200 })]);
  return records.map(s => ({ id: s.id, title: s.sessionTitle ?? '', className: classes.records.find(c => has(s.class, c.id))?.className ?? '', date: s.sessionDate ?? '', opensAt: s.opensAt ?? null, closesAt: s.closesAt ?? null, open: !!s.closesAt && new Date(s.closesAt).getTime() > Date.now() }));
});

export const startAttendanceSession = signedInFn({ method: 'POST', description: 'Opens a QR attendance session for a class' })
  .validator(z.object({ classId: z.string(), title: z.string().max(200), minutes: z.number().int().min(5).max(480) }))
  .handler(async ({ data, context }) => {
    const staff = await requireRole(context.user, ACADEMIC);
    const now = Date.now();
    const secret = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    const s = await zite.attendanceSessions.create({ record: { sessionTitle: data.title || 'Class session', class: [data.classId], sessionDate: todayIso(), opensAt: new Date(now).toISOString(), closesAt: new Date(now + data.minutes * 60_000).toISOString(), secret, startedBy: [staff.id] } });
    return { id: s.id };
  });

export const getSessionCode = signedInFn({ method: 'GET', description: 'The current rotating code of a QR attendance session' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ACADEMIC);
    const s = await zite.attendanceSessions.findOne({ id: data.id });
    if (!s?.secret) throw new ZiteError('NOT_FOUND', 'No such session');
    const now = Date.now();
    const w = Math.floor(now / WINDOW_MS);
    const { records } = await zite.studentAttendance.findAll({ filters: { date: s.sessionDate ?? todayIso() }, limit: 2000 });
    return { code: await codeFor(s.secret, w), expiresIn: (w + 1) * WINDOW_MS - now, open: !!s.closesAt && new Date(s.closesAt).getTime() > now, closesAt: s.closesAt ?? null, title: s.sessionTitle ?? '', checkedIn: records.filter(r => r.status === 'Present' || r.status === 'Late').length };
  });

export const closeAttendanceSession = signedInFn({ method: 'POST', description: 'Closes a QR session and marks students who did not check in as absent' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ACADEMIC);
    const s = await zite.attendanceSessions.findOne({ id: data.id });
    if (!s) throw new ZiteError('NOT_FOUND', 'No such session');
    const classId = one(s.class);
    const date = s.sessionDate ?? todayIso();
    const [sections, students, att] = await Promise.all([zite.sections.findAll({ limit: 500 }), zite.students.findAll({ limit: 3000 }), zite.studentAttendance.findAll({ filters: { date }, limit: 3000 })]);
    const secIds = sections.records.filter(x => has(x.class, classId ?? null)).map(x => x.id);
    const marked = new Set(att.records.map(a => one(a.student)));
    const absent = students.records.filter(st => st.status === 'Active' && secIds.includes(one(st.section) ?? '') && !marked.has(st.id));
    for (let i = 0; i < absent.length; i += 100) {
      await zite.studentAttendance.bulkCreate({ records: absent.slice(i, i + 100).map(st => ({ date, student: [st.id], section: one(st.section) ? [one(st.section)!] : [], status: 'Absent' })) });
    }
    await zite.attendanceSessions.update({ id: s.id, record: { closesAt: new Date().toISOString() } });
    return { absent: absent.length };
  });
