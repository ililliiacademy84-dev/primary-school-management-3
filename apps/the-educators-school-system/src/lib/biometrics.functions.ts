// Ported from Project 2 (school-management-system): face & fingerprint attendance,
// adapted to this system's Students / Staff / Student Attendance / Staff Attendance tables.
import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { audit, requireRole, ATTEND } from './access.server';
import { one, todayIso } from './util';

const LATE_AFTER = '08:30';
const nairobiTime = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const parseIds = (s?: string | null) => (s ?? '').split('\n').map(x => x.trim()).filter(Boolean);
const BIO_ADMIN = ['Super Admin', 'School Director', 'Registrar'] as const;

export const listBiometricPeople = signedInFn({ method: 'GET', description: 'Students and staff who can be enrolled for face or fingerprint attendance' }).handler(async ({ context }) => {
  await requireRole(context.user, ATTEND);
  const [students, staff] = await Promise.all([
    zite.students.findAll({ filters: { status: 'Active' }, limit: 2000 }),
    zite.staff.findAll({ limit: 1000 }),
  ]);
  return {
    students: students.records.map(s => ({ id: s.id, fullName: s.fullName ?? '', number: `#${s.admissionNumber ?? ''}`, sectionId: one(s.section) ?? '' })),
    staff: staff.records.filter(s => s.active !== false).map(s => ({ id: s.id, fullName: s.fullName ?? '', role: s.role ?? '' })),
  };
});

export const listEnrollments = signedInFn({ method: 'GET', description: 'Face and fingerprint enrollments for biometric attendance' }).handler(async ({ context }) => {
  await requireRole(context.user, ATTEND);
  const { records } = await zite.biometricEnrollments.findAll({ limit: 2000 });
  return records.map(r => {
    let face: number[] | null = null;
    try { face = r.faceDescriptor ? (JSON.parse(r.faceDescriptor) as number[]) : null; } catch { face = null; }
    return { id: r.id, name: r.personName ?? '', type: (r.personType ?? 'Student') as 'Student' | 'Staff', personRef: r.personRef ?? '', classRef: r.classRef ?? '', face, photo: r.facePhoto ?? '', credentialIds: parseIds(r.credentialIds) };
  });
});

export const saveEnrollment = signedInFn({ method: 'POST', description: 'Enroll a person’s face or fingerprint for attendance' })
  .validator(z.object({
    personType: z.enum(['Student', 'Staff']), personRef: z.string().min(1), personName: z.string().min(1), classRef: z.string().optional(),
    faceDescriptor: z.array(z.number()).length(128).optional(), facePhoto: z.string().url().optional(), credentialId: z.string().max(1024).optional(),
  }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, [...BIO_ADMIN]);
    const { records } = await zite.biometricEnrollments.findAll({ filters: { personRef: data.personRef }, limit: 1 });
    const cur = records[0];
    const creds = parseIds(cur?.credentialIds);
    if (data.credentialId && !creds.includes(data.credentialId)) creds.push(data.credentialId);
    const record = {
      personName: data.personName, personType: data.personType, personRef: data.personRef, classRef: data.classRef ?? cur?.classRef ?? undefined,
      faceDescriptor: data.faceDescriptor ? JSON.stringify(data.faceDescriptor.map(n => Math.round(n * 1e5) / 1e5)) : cur?.faceDescriptor ?? undefined,
      facePhoto: data.facePhoto ?? cur?.facePhoto ?? undefined, credentialIds: creds.join('\n') || undefined, enrolledAt: new Date().toISOString(),
    };
    const r = cur ? await zite.biometricEnrollments.update({ id: cur.id, record }) : await zite.biometricEnrollments.create({ record });
    await audit(context.user, data.faceDescriptor ? 'enroll face' : 'enroll fingerprint', 'Biometrics', r.id, data.personName);
    return { id: r.id };
  });

export const deleteEnrollment = signedInFn({ method: 'POST', description: 'Remove a biometric enrollment' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, [...BIO_ADMIN]);
    await zite.biometricEnrollments.delete({ id: data.id });
    await audit(context.user, 'delete', 'Biometrics', data.id);
  });

export const markBiometric = signedInFn({ method: 'POST', description: 'Record attendance for a person recognised by face or fingerprint' })
  .validator(z.object({ method: z.enum(['Face', 'Fingerprint']), enrollmentId: z.string().optional(), credentialId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ATTEND);
    let e = data.enrollmentId ? await zite.biometricEnrollments.findOne({ id: data.enrollmentId }) : null;
    if (!e && data.credentialId) {
      const { records } = await zite.biometricEnrollments.findAll({ filters: { credentialIds: { contains: data.credentialId } }, limit: 5 });
      e = records.find(r => parseIds(r.credentialIds).includes(data.credentialId!)) ?? null;
    }
    if (!e || !e.personRef) throw new ZiteError('NOT_FOUND', 'Not recognised — please enroll first');
    const date = todayIso();
    const time = nairobiTime();
    const late = time > LATE_AFTER;
    const name = e.personName ?? '';
    if (e.personType === 'Staff') {
      const key = `${e.personRef}|${date}`;
      const { records } = await zite.staffAttendance.findAll({ filters: { attendanceKey: key }, limit: 1 });
      const row = records[0];
      if (row?.checkIn && !row.checkOut && Date.now() - new Date(row.checkIn).getTime() > 30 * 60_000) {
        await zite.staffAttendance.update({ id: row.id, record: { checkOut: new Date().toISOString() } });
        return { name, type: 'Staff', action: `Checked out at ${time}` };
      }
      if (row) return { name, type: 'Staff', action: row.checkOut ? 'Already checked out today' : 'Already checked in today' };
      await zite.staffAttendance.create({ record: { attendanceKey: key, staffMember: [e.personRef], staffName: name, date, checkIn: new Date().toISOString(), status: late ? 'Late' : 'Present', method: data.method } });
      await audit(context.user, `${data.method} check-in`, 'Staff attendance', e.personRef, name);
      return { name, type: 'Staff', action: `Checked in ${late ? 'late ' : ''}at ${time}` };
    }
    const student = await zite.students.findOne({ id: e.personRef });
    if (!student) throw new ZiteError('NOT_FOUND', 'Student record no longer exists');
    const sectionId = one(student.section) ?? (e.classRef || undefined);
    const { records: existing } = await zite.studentAttendance.findAll({ filters: { date, student: student.id }, limit: 1 });
    const status = late ? 'Late' : 'Present';
    if (existing[0]) await zite.studentAttendance.update({ id: existing[0].id, record: { status } });
    else await zite.studentAttendance.create({ record: { date, student: [student.id], section: sectionId ? [sectionId] : [], status } });
    return { name, type: 'Student', action: `Marked ${status} at ${time}` };
  });

export const staffAttendanceFor = signedInFn({ method: 'GET', description: 'Staff check-ins and check-outs for a date' })
  .validator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ATTEND);
    const [att, staff] = await Promise.all([
      zite.staffAttendance.findAll({ filters: { date: data.date }, limit: 1000 }),
      zite.staff.findAll({ limit: 1000 }),
    ]);
    const byStaff = new Map(att.records.map(r => [one(r.staffMember), r]));
    return staff.records.filter(s => s.active !== false).map(s => {
      const r = byStaff.get(s.id);
      return { id: s.id, name: s.fullName ?? '', role: s.role ?? '', recordId: r?.id ?? null, status: r?.status ?? 'Absent', checkIn: r?.checkIn ?? '', checkOut: r?.checkOut ?? '', method: r?.method ?? '' };
    }).sort((x, y) => x.name.localeCompare(y.name));
  });

export const setStaffAttendance = signedInFn({ method: 'POST', description: 'Manually set a staff member’s attendance for a date' })
  .validator(z.object({ staffId: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), status: z.enum(['Present', 'Late', 'Absent', 'Leave']) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, [...BIO_ADMIN]);
    const s = await zite.staff.findOne({ id: data.staffId });
    if (!s) throw new ZiteError('NOT_FOUND', 'Staff not found');
    await zite.staffAttendance.bulkCreate({
      records: [{ attendanceKey: `${s.id}|${data.date}`, staffMember: [s.id], staffName: s.fullName ?? '', date: data.date, status: data.status, method: 'Manual' }],
      matchOn: ['attendanceKey'],
    });
    await audit(context.user, `set ${data.status}`, 'Staff attendance', s.id, data.date);
  });
