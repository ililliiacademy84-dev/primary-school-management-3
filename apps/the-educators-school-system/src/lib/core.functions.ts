import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { childrenOf } from './portal.server';
import { accountBlock, getStaffFor, getStudentFor, requireRole, ADMIN, ALL } from './access.server';
import { one } from './util';

export const getMe = signedInFn({ method: 'GET', description: "The signed-in person's staff profile and role" }).handler(
  async ({ context }) => {
    const blocked = await accountBlock(context.user.email);
    if (blocked) return { blocked, parent: null, student: null, staff: null, session: '', schoolName: 'The Educators', ppsName: '' };
    const [staff, settings] = await Promise.all([
      getStaffFor(context.user),
      zite.schoolSettings.findAll({ limit: 50 }),
    ]);
    const get = (k: string) => settings.records.find(r => r.settingKey === k)?.value ?? '';
    const student = staff ? null : await getStudentFor(context.user);
    const kids = staff || student ? [] : await childrenOf(context.user);
    return {
      blocked: null as null | { status: string; reason: string; until: string | null },
      parent: kids.length ? { name: context.user.name || kids[0].guardianName || 'Parent' } : null,
      student: student ? { id: student.id, name: student.fullName ?? '', photo: student.photo?.[0]?.url ?? null } : null,
      staff: staff ? { id: staff.id, name: staff.fullName ?? '', role: staff.role ?? 'Teacher', photo: staff.photo?.[0]?.url ?? null } : null,
      session: get('session') || '2026-2027',
      schoolName: get('schoolName') || 'The Educators',
      ppsName: get('ppsName') || 'Pre-Primary School',
    };
  },
);

export const getStructure = signedInFn({ method: 'GET', description: 'Classes, sections, subjects and staff of the school' }).handler(
  async ({ context }) => {
    await requireRole(context.user, ALL);
    const [classes, sections, subjects, staff, counts] = await Promise.all([
      zite.classes.findAll({ limit: 200, sort: [{ field: 'order', direction: 'asc' }] }),
      zite.sections.findAll({ limit: 500 }),
      zite.subjects.findAll({ limit: 1000 }),
      zite.staff.findAll({ limit: 500 }),
      zite.sql({
        query: `SELECT l."sectionsId" AS sid, COUNT(*) AS n FROM "SectionsStudents" l JOIN "Students" s ON s.id = l."studentsId" WHERE s."status" = 'Active' GROUP BY 1`,
      }),
    ]);
    const countMap = new Map(counts.rows.map(r => [String(r.sid), Number(r.n)]));
    const classList = classes.records.map(c => ({ id: c.id, name: c.className ?? '', order: c.order ?? 0, monthlyFee: c.monthlyFee ?? 0, level: c.educationalLevel ?? '' }));
    const className = new Map(classList.map(c => [c.id, c.name]));
    return {
      classes: classList,
      sections: sections.records
        .map(s => ({
          id: s.id,
          name: s.sectionName ?? '',
          classId: one(s.class) ?? '',
          teacherId: one(s.classTeacher) ?? null,
          label: `${className.get(one(s.class) ?? '') ?? '?'} — ${s.sectionName ?? ''}`,
          strength: countMap.get(s.id) ?? 0,
          capacity: s.capacity ?? 0,
          classroom: s.classroom ?? '',
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
      subjects: subjects.records.map(s => ({ id: s.id, name: s.subjectName ?? '', classId: one(s.class) ?? '', teacherId: one(s.teacher) ?? null })),
      staff: staff.records.map(s => ({
        id: s.id, name: s.fullName ?? '', email: s.email ?? '', phone: s.phone ?? '', role: s.role ?? 'Teacher',
        gender: s.gender ?? '', monthlySalary: s.monthlySalary ?? 0, active: s.active !== false,
        staffId: s.staffId ?? '', qualification: s.qualification ?? '', specialization: s.specialization ?? '', employmentDate: s.employmentDate ?? null,
        levels: (s.assignedLevels ?? []) as string[], employmentStatus: (s.employmentStatus ?? 'Active') as 'Active' | 'On Leave' | 'Resigned',
      })),
    };
  },
);

export const searchStudents = signedInFn({ method: 'GET', description: 'Quick search of students by name or admission number' })
  .validator(z.object({ q: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    if (data.q.trim().length < 2) return [];
    const { rows } = await zite.sql({
      query: `SELECT id, "fullName", "admissionNumber" FROM "Students" WHERE "fullName" ILIKE $1 OR CAST("admissionNumber" AS TEXT) = $2 ORDER BY "fullName" LIMIT 8`,
      params: [`%${data.q.trim()}%`, data.q.trim()],
    });
    return rows.map(r => ({ id: String(r.id), name: String(r.fullName ?? ''), admissionNumber: Number(r.admissionNumber ?? 0) }));
  });

export const saveSettings = signedInFn({ method: 'POST', description: 'Updates the current session and school name' })
  .validator(z.object({ session: z.string().min(4), schoolName: z.string().min(2), ppsName: z.string().min(2) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    await zite.schoolSettings.bulkCreate({
      records: [
        { settingKey: 'session', value: data.session },
        { settingKey: 'schoolName', value: data.schoolName },
        { settingKey: 'ppsName', value: data.ppsName },
      ],
      matchOn: ['settingKey'],
    });
  });
