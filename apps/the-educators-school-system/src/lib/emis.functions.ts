import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, EMIS, ADMIN, ALL, audit } from './access.server';

type Issue = { entity: string; record: string; problem: string };

/** Checks the records EMIS needs: every active student has gender, birth date, class and level; every class a level; every teacher an ID and qualification. */
export const validateEmis = signedInFn({ method: 'POST', description: 'Validates school data for EMIS and logs the result' }).handler(async ({ context }) => {
  await requireRole(context.user, EMIS);
  const [students, classes, teachers] = await Promise.all([
    zite.sql({
      query: `SELECT s."admissionNumber", s."fullName", s."gender", s."dateOfBirth", s."academicYear", sec.id AS sid, c."educationalLevel" AS lvl
        FROM "Students" s LEFT JOIN "SectionsStudents" ss ON ss."studentsId" = s.id LEFT JOIN "Sections" sec ON sec.id = ss."sectionsId"
        LEFT JOIN "ClassesSections" cs ON cs."sectionsId" = sec.id LEFT JOIN "Classes" c ON c.id = cs."classesId" WHERE s."status" = 'Active'`,
    }),
    zite.sql({ query: `SELECT "className", "educationalLevel" FROM "Classes"` }),
    zite.sql({ query: `SELECT "fullName", "staffId", "qualification", "gender" FROM "Staff" WHERE "role" = 'Teacher' AND COALESCE("active", true)` }),
  ]);
  const issues: Issue[] = [];
  for (const s of students.rows) {
    const rec = `#${s.admissionNumber} ${s.fullName}`;
    if (!s.gender) issues.push({ entity: 'Student', record: rec, problem: 'Missing gender' });
    if (!s.dateOfBirth) issues.push({ entity: 'Student', record: rec, problem: 'Missing date of birth' });
    if (!s.sid) issues.push({ entity: 'Student', record: rec, problem: 'Not assigned to a class' });
    else if (!s.lvl) issues.push({ entity: 'Student', record: rec, problem: 'Class has no educational level' });
    if (!s.academicYear) issues.push({ entity: 'Student', record: rec, problem: 'Missing academic year' });
  }
  for (const c of classes.rows) if (!c.educationalLevel) issues.push({ entity: 'Class', record: String(c.className), problem: 'Missing educational level' });
  for (const t of teachers.rows) {
    if (!t.staffId) issues.push({ entity: 'Teacher', record: String(t.fullName), problem: 'Missing teacher ID' });
    if (!t.qualification) issues.push({ entity: 'Teacher', record: String(t.fullName), problem: 'Missing qualification' });
    if (!t.gender) issues.push({ entity: 'Teacher', record: String(t.fullName), problem: 'Missing gender' });
  }
  const total = students.rows.length + classes.rows.length + teachers.rows.length;
  await zite.emisSyncLogs.create({
    record: {
      title: `Validation of ${total} records`, kind: 'Validation', status: issues.length === 0 ? 'Success' : 'Warning', recordCount: total,
      errors: issues.slice(0, 300).map(i => `${i.entity} ${i.record}: ${i.problem}`).join('\n'),
    },
  });
  await audit(context.user, 'validate', 'EMIS', '-', `${issues.length} issues`);
  return { total, issues: issues.slice(0, 500) };
});

/** The EMIS dataset: school profile, enrollment per level and gender, teachers and attendance. The page turns it into CSV/Excel. */
export const getEmisDataset = signedInFn({ method: 'GET', description: 'Prepares the EMIS dataset from live records' }).handler(async ({ context }) => {
  await requireRole(context.user, EMIS);
  const [settings, enrol, teachers, att, students] = await Promise.all([
    zite.schoolSettings.findAll({ limit: 50 }),
    zite.sql({
      query: `SELECT COALESCE(c."educationalLevel", 'Unassigned') AS lvl, COALESCE(c."className", '—') AS cls,
          COUNT(*) FILTER (WHERE s."gender" = 'Male') AS male, COUNT(*) FILTER (WHERE s."gender" = 'Female') AS female
        FROM "Students" s LEFT JOIN "SectionsStudents" ss ON ss."studentsId" = s.id LEFT JOIN "ClassesSections" cs ON cs."sectionsId" = ss."sectionsId"
        LEFT JOIN "Classes" c ON c.id = cs."classesId" WHERE s."status" = 'Active' GROUP BY 1, 2 ORDER BY 1, 2`,
    }),
    zite.sql({ query: `SELECT "staffId", "fullName", "gender", "qualification", "specialization", "assignedLevels", "employmentStatus" FROM "Staff" WHERE "role" = 'Teacher' AND COALESCE("active", true) ORDER BY "fullName"` }),
    zite.sql({ query: `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE "status" IN ('Present', 'Late')) AS present FROM "StudentAttendance" WHERE "date" >= (CURRENT_DATE - INTERVAL '30 days')` }),
    zite.sql({
      query: `SELECT s."admissionNumber", s."fullName", s."gender", s."dateOfBirth", s."academicYear", s."admissionDate", c."className", c."educationalLevel" AS lvl
        FROM "Students" s LEFT JOIN "SectionsStudents" ss ON ss."studentsId" = s.id LEFT JOIN "ClassesSections" cs ON cs."sectionsId" = ss."sectionsId"
        LEFT JOIN "Classes" c ON c.id = cs."classesId" WHERE s."status" = 'Active' ORDER BY s."admissionNumber" LIMIT 2000`,
    }),
  ]);
  const get = (k: string) => settings.records.find(r => r.settingKey === k)?.value ?? '';
  const a = att.rows[0] ?? {};
  return {
    school: { name: get('schoolName') || 'The Educators', session: get('session'), ppsName: get('ppsName') || 'Pre-Primary School', preparedAt: new Date().toISOString() },
    enrollment: enrol.rows.map(r => ({ level: String(r.lvl), className: String(r.cls), male: Number(r.male), female: Number(r.female), total: Number(r.male) + Number(r.female) })),
    teachers: teachers.rows.map(r => ({ teacherId: String(r.staffId ?? ''), name: String(r.fullName ?? ''), gender: String(r.gender ?? ''), qualification: String(r.qualification ?? ''), specialization: String(r.specialization ?? ''), levels: Array.isArray(r.assignedLevels) ? r.assignedLevels.join('; ') : '', status: String(r.employmentStatus ?? 'Active') })),
    attendanceRate30d: Number(a.total) ? Math.round((Number(a.present) / Number(a.total)) * 1000) / 10 : null,
    students: students.rows.map(r => ({ studentId: Number(r.admissionNumber ?? 0), name: String(r.fullName ?? ''), gender: String(r.gender ?? ''), dateOfBirth: r.dateOfBirth ? String(r.dateOfBirth).slice(0, 10) : '', level: String(r.lvl ?? ''), className: String(r.className ?? ''), academicYear: String(r.academicYear ?? ''), enrolled: r.admissionDate ? String(r.admissionDate).slice(0, 10) : '' })),
  };
});

export const logEmisExport = signedInFn({ method: 'POST', description: 'Records an EMIS file export in the sync history' })
  .validator(z.object({ format: z.enum(['CSV', 'Excel']), recordCount: z.number().int().min(0) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, EMIS);
    await zite.emisSyncLogs.create({ record: { title: `EMIS ${data.format} export`, kind: 'Export', status: 'Success', recordCount: data.recordCount, errors: '' } });
    await audit(context.user, 'export', 'EMIS', '-', `${data.format}, ${data.recordCount} records`);
  });

/** Reconciles an EMIS reference file (Student ID, Name) against the school's records and logs mismatches. Nothing is overwritten. */
export const importEmisFile = signedInFn({ method: 'POST', description: 'Reconciles an imported EMIS file against school records' })
  .validator(z.object({ fileName: z.string(), rows: z.array(z.object({ studentId: z.string(), name: z.string() })).max(5000) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, EMIS);
    const { rows } = await zite.sql({ query: `SELECT "admissionNumber", "fullName" FROM "Students" WHERE "status" = 'Active'` });
    const ours = new Map(rows.map(r => [String(r.admissionNumber), String(r.fullName ?? '')]));
    const errors: string[] = [];
    const seen = new Set<string>();
    for (const r of data.rows) {
      seen.add(r.studentId);
      const name = ours.get(r.studentId);
      if (name === undefined) errors.push(`Student ID ${r.studentId} (${r.name}) is in the file but not active in the school`);
      else if (name.trim().toLowerCase() !== r.name.trim().toLowerCase()) errors.push(`Student ID ${r.studentId}: name differs (file "${r.name}", school "${name}")`);
    }
    for (const [id, name] of ours) if (!seen.has(id)) errors.push(`Student ID ${id} (${name}) is missing from the file`);
    const status = data.rows.length === 0 ? 'Failed' : errors.length ? 'Warning' : 'Success';
    await zite.emisSyncLogs.create({ record: { title: `Import ${data.fileName}`, kind: 'Import', status, recordCount: data.rows.length, errors: errors.slice(0, 300).join('\n') } });
    await audit(context.user, 'import', 'EMIS', data.fileName, `${data.rows.length} rows, ${errors.length} issues`);
    return { matched: data.rows.length - errors.filter(e => e.includes('in the file')).length, issues: errors.slice(0, 300), status };
  });

export const listEmisLogs = signedInFn({ method: 'GET', description: 'EMIS synchronization history' }).handler(async ({ context }) => {
  await requireRole(context.user, EMIS);
  const { rows } = await zite.sql({
    query: `SELECT l.id, l."title", l."kind", l."status", l."recordCount", l."errors", l."createdAt", u."name" AS "runBy" FROM "EmisSyncLogs" l
      LEFT JOIN "ziteUsers" u ON u.id = l.created_by ORDER BY l."createdAt" DESC LIMIT 100`,
  });
  return rows.map(r => ({ id: String(r.id), title: String(r.title ?? ''), kind: String(r.kind ?? ''), status: String(r.status ?? ''), recordCount: Number(r.recordCount ?? 0), errors: String(r.errors ?? ''), createdAt: r.createdAt ? String(r.createdAt) : null, runBy: String(r.runBy ?? '') }));
});

export const listAuditEntities = signedInFn({ method: 'GET', description: 'The kinds of records that appear in the audit log, for filtering' }).handler(async ({ context }) => {
  await requireRole(context.user, ADMIN);
  const { rows } = await zite.sql({ query: `SELECT DISTINCT "entity" FROM "AuditLogs" WHERE "entity" IS NOT NULL AND "entity" <> '' ORDER BY 1` });
  return rows.map(r => String(r.entity));
});

export const listAuditLogs = signedInFn({ method: 'GET', description: 'Audit trail of sensitive actions' })
  .validator(z.object({ q: z.string().default(''), entity: z.string().default(''), from: z.string().default(''), to: z.string().default('') }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    // Module (entity) and date-range filters come from Project 2's audit log.
    const { rows } = await zite.sql({
      query: `SELECT id, "action", "entity", "entityId", "details", "actorEmail", "createdAt" FROM "AuditLogs"
        WHERE ($1::text = '' OR "entity" ILIKE $2 OR "actorEmail" ILIKE $2 OR "action" ILIKE $2 OR "details" ILIKE $2)
          AND ($3::text = '' OR "entity" = $3)
          AND ($4::text = '' OR "createdAt" >= ($4::date AT TIME ZONE 'Africa/Nairobi'))
          AND ($5::text = '' OR "createdAt" < (($5::date + 1) AT TIME ZONE 'Africa/Nairobi'))
        ORDER BY "createdAt" DESC LIMIT 500`,
      params: [data.q, `%${data.q}%`, data.entity, data.from, data.to],
    });
    return rows.map(r => ({ id: String(r.id), action: String(r.action ?? ''), entity: String(r.entity ?? ''), entityId: String(r.entityId ?? ''), details: String(r.details ?? ''), actor: String(r.actorEmail ?? ''), createdAt: r.createdAt ? String(r.createdAt) : null }));
  });

export const getMyProfile = signedInFn({ method: 'GET', description: "The signed-in person's own staff profile" }).handler(async ({ context }) => {
  const me = await requireRole(context.user, ALL);
  return {
    name: me.fullName ?? '', email: me.email ?? '', phone: me.phone ?? '', role: me.role ?? '', staffId: me.staffId ?? '',
    qualification: me.qualification ?? '', specialization: me.specialization ?? '', photo: me.photo?.[0]?.url ?? null,
  };
});

export const updateMyProfile = signedInFn({ method: 'POST', description: 'Updates the signed-in person’s phone, photo and qualifications' })
  .validator(z.object({ phone: z.string().max(30), qualification: z.string().max(200), specialization: z.string().max(200), photoUrl: z.string().url().nullable() }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ALL);
    await zite.staff.update({ id: me.id, record: { phone: data.phone, qualification: data.qualification, specialization: data.specialization, ...(data.photoUrl ? { photo: [data.photoUrl] } : {}) } });
    await audit(context.user, 'update', 'Own Profile', me.id);
  });
