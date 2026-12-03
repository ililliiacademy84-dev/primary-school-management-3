import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, HEALTH, audit, notify } from './access.server';
import { one, todayIso } from './util';

const healthInput = z.object({
  studentId: z.string().min(1, { error: 'Choose a student' }),
  title: z.string().min(2),
  recordType: z.enum(['Condition', 'Allergy', 'Medical History', 'Examination', 'Incident']),
  recordDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  severity: z.enum(['Low', 'Medium', 'High']),
  healthStatus: z.enum(['Healthy', 'Under Observation', 'Under Treatment', 'Recovered']),
  details: z.string().max(5000).default(''),
  actionTaken: z.string().max(5000).default(''),
  followUpDate: z.string().nullable().default(null),
});
export type HealthInput = z.infer<typeof healthInput>;

/** Sensitive: only Super Admins and Health Officers, and every read is written to the audit log. */
export const listHealthRecords = signedInFn({ method: 'GET', description: 'Student health records (health staff only)' })
  .validator(z.object({ studentId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, HEALTH);
    const { rows } = await zite.sql({
      query: `SELECT h.id, h."title", h."recordType", h."recordDate", h."severity", h."healthStatus", h."details", h."actionTaken",
          h."followUpDate", h."followUpDone", s.id AS "studentId", s."fullName", s."admissionNumber", s."emergencyContactName", s."emergencyContactPhone", s."guardianPhone"
        FROM "HealthRecords" h LEFT JOIN "HealthRecordsStudents" l ON l."healthRecordsId" = h.id LEFT JOIN "Students" s ON s.id = l."studentsId"
        WHERE ($1::text = '' OR s.id::text = $1::text) ORDER BY h."recordDate" DESC NULLS LAST LIMIT 1000`,
      params: [data.studentId ?? ''],
    });
    await audit(context.user, 'view', 'Health Records', data.studentId ?? 'all', `${rows.length} records`);
    return rows.map(r => ({
      id: String(r.id), title: String(r.title ?? ''), recordType: String(r.recordType ?? ''), recordDate: r.recordDate ? String(r.recordDate).slice(0, 10) : null,
      severity: String(r.severity ?? 'Low'), healthStatus: String(r.healthStatus ?? ''), details: String(r.details ?? ''), actionTaken: String(r.actionTaken ?? ''),
      followUpDate: r.followUpDate ? String(r.followUpDate).slice(0, 10) : null, followUpDone: Boolean(r.followUpDone),
      studentId: r.studentId ? String(r.studentId) : '', studentName: String(r.fullName ?? '—'), admissionNumber: Number(r.admissionNumber ?? 0),
      emergency: [r.emergencyContactName, r.emergencyContactPhone ?? r.guardianPhone].filter(Boolean).join(' · '),
    }));
  });

export const saveHealthRecord = signedInFn({ method: 'POST', description: 'Creates or edits a student health record' })
  .validator(healthInput.extend({ id: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, HEALTH);
    const student = await zite.students.findOne({ id: data.studentId });
    if (!student) throw new ZiteError('NOT_FOUND', 'Student not found');
    const record = {
      student: data.studentId, title: data.title, recordType: data.recordType, recordDate: data.recordDate, severity: data.severity,
      healthStatus: data.healthStatus, details: data.details, actionTaken: data.actionTaken, followUpDate: data.followUpDate,
    };
    const saved = data.id ? await zite.healthRecords.update({ id: data.id, record }) : await zite.healthRecords.create({ record: { ...record, followUpDone: false } });
    await audit(context.user, data.id ? 'update' : 'create', 'Health Record', saved.id, `${student.fullName}: ${data.title}`);
    if (!data.id && data.severity === 'High')
      await notify({ title: 'High-severity health case', message: `${student.fullName}: ${data.title}`, category: 'Health', roles: ['Super Admin', 'Health Officer', 'School Director'], link: '/health' });
  });

export const completeFollowUp = signedInFn({ method: 'POST', description: 'Marks a health follow-up as done, optionally scheduling the next one' })
  .validator(z.object({ id: z.string(), note: z.string().default(''), nextDate: z.string().nullable().default(null) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, HEALTH);
    const r = await zite.healthRecords.findOne({ id: data.id });
    if (!r) throw new ZiteError('NOT_FOUND', 'Record not found');
    const action = [r.actionTaken, data.note && `[${todayIso()}] ${data.note}`].filter(Boolean).join('\n');
    await zite.healthRecords.update({ id: data.id, record: { followUpDone: !data.nextDate, followUpDate: data.nextDate ?? r.followUpDate ?? null, actionTaken: action } });
    await audit(context.user, 'follow-up', 'Health Record', data.id, data.note);
  });

export const deleteHealthRecord = signedInFn({ method: 'POST', description: 'Deletes a health record' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, HEALTH);
    const r = await zite.healthRecords.findOne({ id: data.id });
    await zite.healthRecords.delete({ id: data.id });
    await audit(context.user, 'delete', 'Health Record', data.id, `${r?.title ?? ''} (student ${one(r?.student) ?? ''})`);
  });
