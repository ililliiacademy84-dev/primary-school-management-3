import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ADMIN, ALL } from './access.server';
import { one, todayIso } from './util';

export const saveClass = signedInFn({ method: 'POST', description: 'Creates or renames a class' })
  .validator(z.object({ id: z.string().optional(), name: z.string().min(1), order: z.number(), monthlyFee: z.number().min(0), level: z.string().default('') }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const record = { className: data.name, order: data.order, monthlyFee: data.monthlyFee, educationalLevel: data.level || null };
    if (data.id) await zite.classes.update({ id: data.id, record });
    else {
      const c = await zite.classes.create({ record });
      await zite.sections.create({ record: { sectionName: 'A', class: c.id } });
    }
  });

export const deleteClass = signedInFn({ method: 'POST', description: 'Deletes a class that has no students' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const { rows } = await zite.sql({
      query: `SELECT COUNT(*) AS c FROM "ClassesSections" cs JOIN "SectionsStudents" ss ON ss."sectionsId"=cs."sectionsId" WHERE cs."classesId"=$1`,
      params: [data.id],
    });
    if (Number(rows[0]?.c ?? 0) > 0) throw new ZiteError('CONFLICT', 'This class still has students. Move them first, or just rename it.');
    const secs = await zite.sections.findAll({ filters: { class: data.id }, limit: 50 });
    await Promise.all(secs.records.map(s => zite.sections.delete({ id: s.id })));
    await zite.classes.delete({ id: data.id });
  });

export const saveSection = signedInFn({ method: 'POST', description: 'Creates or edits a section' })
  .validator(z.object({ id: z.string().optional(), classId: z.string(), name: z.string().min(1), teacherId: z.string().nullable(), capacity: z.number().min(0).default(0), classroom: z.string().default('') }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const record = { sectionName: data.name, class: data.classId, classTeacher: data.teacherId, capacity: data.capacity || null, classroom: data.classroom || null };
    if (data.id) await zite.sections.update({ id: data.id, record });
    else await zite.sections.create({ record });
  });

export const deleteSection = signedInFn({ method: 'POST', description: 'Deletes an empty section' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const st = await zite.students.findAll({ filters: { section: data.id }, limit: 1 });
    if (st.records.length) throw new ZiteError('CONFLICT', 'This section still has students.');
    await zite.sections.delete({ id: data.id });
  });

export const saveSubject = signedInFn({ method: 'POST', description: 'Creates or edits a subject for a class' })
  .validator(z.object({ id: z.string().optional(), classId: z.string(), name: z.string().min(1), teacherId: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const record = { subjectName: data.name, class: data.classId, teacher: data.teacherId };
    if (data.id) await zite.subjects.update({ id: data.id, record });
    else await zite.subjects.create({ record });
  });

export const deleteSubject = signedInFn({ method: 'POST', description: 'Deletes a subject' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    await zite.subjects.delete({ id: data.id });
  });

// Staff
export const saveStaff = signedInFn({ method: 'POST', description: 'Adds or edits a staff member and their sign-in role' })
  .validator(z.object({
    id: z.string().optional(), name: z.string().min(2), email: z.string().email(), phone: z.string().default(''),
    role: z.enum(['Super Admin', 'Accountant', 'Teacher', 'Homeroom Teacher', 'School Director', 'Registrar', 'Health Officer', 'Report Officer', 'EMIS Officer']), gender: z.enum(['Male', 'Female']), monthlySalary: z.number().min(0), active: z.boolean(),
    staffId: z.string().default(''), qualification: z.string().default(''), specialization: z.string().default(''), employmentDate: z.string().nullable().default(null),
    levels: z.array(z.string()).default([]), employmentStatus: z.enum(['Active', 'On Leave', 'Resigned']).default('Active'),
  }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ADMIN);
    if (data.id === me.id && (data.role !== 'Super Admin' || !data.active)) throw new ZiteError('BAD_REQUEST', "You can't remove your own admin access.");
    const record = { fullName: data.name, email: data.email.toLowerCase(), phone: data.phone, role: data.role, gender: data.gender, monthlySalary: data.monthlySalary, active: data.active,
      staffId: data.staffId || null, qualification: data.qualification || null, specialization: data.specialization || null, employmentDate: data.employmentDate, assignedLevels: data.levels, employmentStatus: data.employmentStatus };
    if (data.id) await zite.staff.update({ id: data.id, record });
    else await zite.staff.create({ record });
  });

export const deleteStaff = signedInFn({ method: 'POST', description: 'Removes a staff member' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ADMIN);
    if (data.id === me.id) throw new ZiteError('BAD_REQUEST', "You can't delete yourself.");
    await zite.staff.delete({ id: data.id });
  });

// Notices
const audience = z.enum(['Everyone', 'Staff Only', 'Class']);
export const listNotices = signedInFn({ method: 'GET', description: 'School noticeboard posts' }).handler(async ({ context }) => {
  await requireRole(context.user, ALL);
  const { records } = await zite.notices.findAll({ limit: 500, sort: [{ field: 'postedAt', direction: 'desc' }] });
  const today = todayIso();
  return records.map(n => ({
    id: n.id, title: n.title ?? '', body: n.body ?? '', audience: (n.audience ?? 'Everyone') as z.infer<typeof audience>,
    classId: one(n.class) ?? null, expiresOn: n.expiresOn ?? null, postedAt: n.postedAt ?? null,
    expired: !!n.expiresOn && n.expiresOn.slice(0, 10) < today,
  }));
});

export const saveNotice = signedInFn({ method: 'POST', description: 'Posts or edits a notice' })
  .validator(z.object({ id: z.string().optional(), title: z.string().min(2), body: z.string().default(''), audience, classId: z.string().nullable(), expiresOn: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const record = { title: data.title, body: data.body, audience: data.audience, class: data.audience === 'Class' ? data.classId : null, expiresOn: data.expiresOn };
    if (data.id) await zite.notices.update({ id: data.id, record });
    else await zite.notices.create({ record });
  });

export const deleteNotice = signedInFn({ method: 'POST', description: 'Deletes a notice' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    await zite.notices.delete({ id: data.id });
  });

// Homework diary
export const listDiary = signedInFn({ method: 'GET', description: 'Homework diary entries for a date' })
  .validator(z.object({ date: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    const { records } = await zite.homeworkDiary.findAll({ filters: { diaryDate: data.date }, limit: 500 });
    return records.map(d => ({ id: d.id, task: d.task ?? '', sectionId: one(d.section) ?? '', subjectId: one(d.subject) ?? '', date: d.diaryDate ?? '' }));
  });

export const saveDiary = signedInFn({ method: 'POST', description: 'Adds or edits a homework diary entry' })
  .validator(z.object({ id: z.string().optional(), date: z.string(), sectionId: z.string(), subjectId: z.string(), task: z.string().min(2) }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ALL);
    if (['Teacher', 'Homeroom Teacher'].includes(me.role ?? '')) {
      const [sec, sub] = await Promise.all([zite.sections.findOne({ id: data.sectionId }), zite.subjects.findOne({ id: data.subjectId })]);
      if (one(sec?.classTeacher) !== me.id && one(sub?.teacher) !== me.id) throw new ZiteError('FORBIDDEN', 'You can only add diaries for your own classes.');
    }
    const record = { diaryDate: data.date, section: data.sectionId, subject: data.subjectId, task: data.task };
    if (data.id) await zite.homeworkDiary.update({ id: data.id, record });
    else await zite.homeworkDiary.create({ record });
  });

export const deleteDiary = signedInFn({ method: 'POST', description: 'Deletes a homework diary entry' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    await zite.homeworkDiary.delete({ id: data.id });
  });
