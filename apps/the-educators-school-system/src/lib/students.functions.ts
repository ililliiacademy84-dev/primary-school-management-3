import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, REGISTRY, ALL, notify, audit } from './access.server';
import { one, todayIso } from './util';

const studentInput = z.object({
  fullName: z.string().min(2),
  sectionId: z.string().min(1),
  dateOfBirth: z.string().nullable(),
  gender: z.enum(['Male', 'Female']),
  guardianName: z.string().min(2),
  guardianPhone: z.string().min(7),
  familyCode: z.string().optional().default(''),
  address: z.string().optional().default(''),
  photoUrl: z.string().nullable().optional(),
  feeDiscount: z.number().min(0).default(0),
  emergencyName: z.string().optional().default(''),
  emergencyPhone: z.string().optional().default(''),
  academicYear: z.string().optional().default(''),
  studentEmail: z.string().optional().default(''),
  guardianEmail: z.string().optional().default(''),
});
export type StudentInput = z.infer<typeof studentInput>;

const toRecord = (d: StudentInput) => ({
  fullName: d.fullName,
  section: d.sectionId,
  dateOfBirth: d.dateOfBirth,
  gender: d.gender,
  guardianName: d.guardianName,
  guardianPhone: d.guardianPhone,
  familyCode: d.familyCode || null,
  address: d.address || null,
  feeDiscount: d.feeDiscount,
  emergencyContactName: d.emergencyName || null,
  emergencyContactPhone: d.emergencyPhone || null,
  academicYear: d.academicYear || null,
  studentEmail: d.studentEmail ? d.studentEmail.trim().toLowerCase() : null,
  guardianEmail: d.guardianEmail ? d.guardianEmail.trim().toLowerCase() : null,
  ...(d.photoUrl !== undefined ? { photo: d.photoUrl ? [d.photoUrl] : [] } : {}),
});

const view = (s: Awaited<ReturnType<typeof zite.students.findOne>> & {}) => ({
  id: s.id,
  fullName: s.fullName ?? '',
  admissionNumber: s.admissionNumber ?? 0,
  sectionId: one(s.section) ?? '',
  dateOfBirth: s.dateOfBirth ?? null,
  gender: s.gender ?? '',
  guardianName: s.guardianName ?? '',
  guardianPhone: s.guardianPhone ?? '',
  studentEmail: s.studentEmail ?? '',
  guardianEmail: s.guardianEmail ?? '',
  familyCode: s.familyCode ?? '',
  address: s.address ?? '',
  photo: s.photo?.[0]?.url ?? null,
  admissionDate: s.admissionDate ?? null,
  feeDiscount: s.feeDiscount ?? 0,
  status: s.status ?? 'Active',
  transferDate: (s as { transferDate?: string }).transferDate ?? null,
  emergencyName: s.emergencyContactName ?? '',
  emergencyPhone: s.emergencyContactPhone ?? '',
  academicYear: s.academicYear ?? '',
});
export type StudentView = ReturnType<typeof view>;

export const listStudents = signedInFn({ method: 'GET', description: 'All students with their section' }).handler(async ({ context }) => {
  const me = await requireRole(context.user, ALL);
  const { records } = await zite.students.findAll({ limit: 2000, sort: [{ field: 'admissionNumber', direction: 'desc' }] });
  if (me.role !== 'Teacher') return records.map(view);
  const [secs, subs] = await Promise.all([zite.sections.findAll({ limit: 500 }), zite.subjects.findAll({ filters: { teacher: me.id }, limit: 500 })]);
  const myClasses = new Set(subs.records.map(s => one(s.class)));
  const mySecs = new Set(secs.records.filter(s => one(s.classTeacher) === me.id || myClasses.has(one(s.class))).map(s => s.id));
  return records.filter(s => mySecs.has(one(s.section) ?? '')).map(view);
});

export const getStudentProfile = signedInFn({ method: 'GET', description: "One student's details, fees, attendance and marks" })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    const s = await zite.students.findOne({ id: data.id });
    if (!s) return null;
    const [inv, att, marks] = await Promise.all([
      zite.sql({
        query: `SELECT i.id, i."invoiceNumber", i."feeMonth", i."amount", i."discount", i."status",
          COALESCE((SELECT SUM(p."amount") FROM "FeeInvoicesPayments" l JOIN "Payments" p ON p.id=l."paymentsId" WHERE l."feeInvoicesId"=i.id),0) AS paid
          FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id WHERE ls."studentsId"=$1 AND i."status" <> 'Deleted' ORDER BY i."feeMonth" DESC`,
        params: [data.id],
      }),
      zite.sql({
        query: `SELECT a."status", COUNT(*) AS c FROM "StudentAttendance" a JOIN "StudentAttendanceStudents" l ON l."studentAttendanceId"=a.id WHERE l."studentsId"=$1 GROUP BY 1`,
        params: [data.id],
      }),
      zite.sql({
        query: `SELECT e."examName" AS exam, e."totalMarks" AS total, sb."subjectName" AS subject, m."marksObtained" AS marks, m."teacherRemark" AS remark
          FROM "Marks" m JOIN "MarksStudents" ms ON ms."marksId"=m.id
          JOIN "ExamsMarks" em ON em."marksId"=m.id JOIN "Exams" e ON e.id=em."examsId"
          LEFT JOIN "MarksSubjects" msb ON msb."marksId"=m.id LEFT JOIN "Subjects" sb ON sb.id=msb."subjectsId"
          WHERE ms."studentsId"=$1 ORDER BY e."startDate" DESC, sb."subjectName"`,
        params: [data.id],
      }),
    ]);
    return {
      student: view(s),
      invoices: inv.rows.map(r => ({
        id: String(r.id), number: Number(r.invoiceNumber ?? 0), month: String(r.feeMonth ?? ''),
        net: Number(r.amount ?? 0) - Number(r.discount ?? 0), paid: Number(r.paid ?? 0), status: String(r.status ?? ''),
      })),
      attendance: Object.fromEntries(att.rows.map(r => [String(r.status), Number(r.c)])) as Record<string, number>,
      marks: marks.rows.map(r => ({
        exam: String(r.exam ?? ''), total: Number(r.total ?? 100), subject: String(r.subject ?? ''), marks: Number(r.marks ?? 0), remark: String(r.remark ?? ''),
      })),
    };
  });

export const admitStudent = signedInFn({ method: 'POST', description: 'Admits a new student' })
  .validator(studentInput.extend({ inquiryId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    const s = await zite.students.create({ record: { ...toRecord(data), admissionDate: todayIso(), status: 'Active' } });
    if (data.inquiryId) await zite.admissionInquiries.update({ id: data.inquiryId, record: { status: 'Converted' } });
    await Promise.all([
      notify({ title: 'New student registered', message: `${data.fullName} was admitted (No. ${s.admissionNumber ?? ''}).`, category: 'Registration', roles: ['Super Admin', 'School Director', 'Registrar'], link: `/students/${s.id}` }),
      audit(context.user, 'create', 'Student', s.id, data.fullName),
    ]);
    return { id: s.id, admissionNumber: s.admissionNumber ?? 0 };
  });

export const bulkAdmit = signedInFn({ method: 'POST', description: 'Admits many students from an imported spreadsheet' })
  .validator(z.object({ rows: z.array(studentInput).min(1).max(500) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    const today = todayIso();
    const recs = data.rows.map(r => ({ ...toRecord(r), admissionDate: today, status: 'Active' }));
    for (let i = 0; i < recs.length; i += 100) await zite.students.bulkCreate({ records: recs.slice(i, i + 100) });
    await notify({ title: 'Students imported', message: `${recs.length} students were admitted from a spreadsheet.`, category: 'Registration', roles: ['Super Admin', 'School Director', 'Registrar'], link: '/students' });
    await audit(context.user, 'bulk create', 'Student', '-', `${recs.length} rows`);
    return { count: recs.length };
  });

export const updateStudent = signedInFn({ method: 'POST', description: "Edits a student's details" })
  .validator(studentInput.extend({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    await zite.students.update({ id: data.id, record: toRecord(data) });
    await audit(context.user, 'update', 'Student', data.id, data.fullName);
  });

export const deleteStudent = signedInFn({ method: 'POST', description: 'Deletes a student record' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    await zite.students.delete({ id: data.id });
    await audit(context.user, 'delete', 'Student', data.id);
  });

export const setStudentStatus = signedInFn({ method: 'POST', description: 'Marks a student transferred, graduated or active again' })
  .validator(z.object({ id: z.string(), status: z.enum(['Active', 'Transferred', 'Graduated', 'Archived']) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    await zite.students.update({
      id: data.id,
      record: { status: data.status, transferDate: data.status === 'Active' ? null : todayIso() } as never,
    });
    await audit(context.user, `status: ${data.status}`, 'Student', data.id);
  });

export const promoteStudents = signedInFn({ method: 'POST', description: 'Moves selected students to another section, or graduates them' })
  .validator(z.object({ ids: z.array(z.string()).min(1), toSectionId: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    if (!data.toSectionId) {
      await Promise.all(data.ids.map(id => zite.students.update({ id, record: { status: 'Graduated' } })));
    } else {
      const sec = await zite.sections.findOne({ id: data.toSectionId });
      if (!sec) throw new ZiteError('NOT_FOUND', 'Target section not found');
      await Promise.all(data.ids.map(id => zite.students.update({ id, record: { section: data.toSectionId } })));
    }
    return { count: data.ids.length };
  });

// Inquiries
const inquiryInput = z.object({
  childName: z.string().min(2),
  guardianName: z.string().min(2),
  phone: z.string().min(7),
  classId: z.string().nullable(),
  notes: z.string().default(''),
  status: z.enum(['New', 'Follow Up', 'Converted', 'Closed']).default('New'),
});

export const listInquiries = signedInFn({ method: 'GET', description: 'Admission inquiries from parents' }).handler(async ({ context }) => {
  await requireRole(context.user, REGISTRY);
  const { records } = await zite.admissionInquiries.findAll({ limit: 1000, sort: [{ field: 'createdAt', direction: 'desc' }] });
  return records.map(r => ({
    id: r.id, childName: r.childName ?? '', guardianName: r.guardianName ?? '', phone: r.phone ?? '',
    classId: one(r.classWanted) ?? null, notes: r.notes ?? '', status: (r.status ?? 'New') as z.infer<typeof inquiryInput>['status'], createdAt: r.createdAt ?? null,
  }));
});

export const saveInquiry = signedInFn({ method: 'POST', description: 'Creates or edits an admission inquiry' })
  .validator(inquiryInput.extend({ id: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    const record = { childName: data.childName, guardianName: data.guardianName, phone: data.phone, classWanted: data.classId, notes: data.notes, status: data.status };
    if (data.id) await zite.admissionInquiries.update({ id: data.id, record });
    else await zite.admissionInquiries.create({ record });
  });

export const deleteInquiry = signedInFn({ method: 'POST', description: 'Deletes an admission inquiry' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, REGISTRY);
    await zite.admissionInquiries.delete({ id: data.id });
  });
