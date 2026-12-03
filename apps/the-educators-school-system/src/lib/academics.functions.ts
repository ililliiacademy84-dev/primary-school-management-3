import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ADMIN, OFFICE, ALL, ACADEMIC } from './access.server';
import { one } from './util';

// Expenses
const category = z.string().min(2);
export const listExpenses = signedInFn({ method: 'GET', description: 'School expenses and their categories' }).handler(async ({ context }) => {
  await requireRole(context.user, OFFICE);
  const { records } = await zite.expenses.findAll({ limit: 2000, sort: [{ field: 'expenseDate', direction: 'desc' }] });
  return records.map(e => ({
    id: e.id, title: e.title ?? '', date: e.expenseDate ?? '', category: e.category ?? 'Other', amount: e.amount ?? 0,
    receipt: e.receipt?.[0] ? { url: e.receipt[0].url, name: e.receipt[0].originalName || e.receipt[0].filename } : null,
  }));
});

export const saveExpense = signedInFn({ method: 'POST', description: 'Adds or edits an expense' })
  .validator(z.object({ id: z.string().optional(), title: z.string().min(2), date: z.string(), category, amount: z.number().positive(), receiptUrl: z.string().nullable().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const record = {
      title: data.title, expenseDate: data.date, category: data.category, amount: data.amount,
      ...(data.receiptUrl !== undefined ? { receipt: data.receiptUrl ? [data.receiptUrl] : [] } : {}),
    };
    if (data.id) await zite.expenses.update({ id: data.id, record });
    else await zite.expenses.create({ record });
  });

export const deleteExpense = signedInFn({ method: 'POST', description: 'Deletes an expense' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    await zite.expenses.delete({ id: data.id });
  });

// Exams
const kind = z.enum(['Term Exam', 'Test', 'Final']);
export const listExams = signedInFn({ method: 'GET', description: 'Exams and tests' }).handler(async ({ context }) => {
  await requireRole(context.user, ALL);
  const { records } = await zite.exams.findAll({ limit: 500, sort: [{ field: 'startDate', direction: 'desc' }] });
  return records.map(e => ({ id: e.id, name: e.examName ?? '', kind: (e.kind ?? 'Term Exam') as z.infer<typeof kind>, session: e.session ?? '', startDate: e.startDate ?? null, totalMarks: e.totalMarks ?? 100 }));
});

export const saveExam = signedInFn({ method: 'POST', description: 'Creates or edits an exam' })
  .validator(z.object({ id: z.string().optional(), name: z.string().min(2), kind, session: z.string(), startDate: z.string().nullable(), totalMarks: z.number().positive() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const record = { examName: data.name, kind: data.kind, session: data.session, startDate: data.startDate, totalMarks: data.totalMarks };
    if (data.id) await zite.exams.update({ id: data.id, record });
    else await zite.exams.create({ record });
  });

export const deleteExam = signedInFn({ method: 'POST', description: 'Deletes an exam and its marks' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const marks = await zite.marks.findAll({ filters: { exam: data.id }, limit: 2000 });
    await Promise.all(marks.records.map(m => zite.marks.delete({ id: m.id })));
    await zite.exams.delete({ id: data.id });
  });

async function assertSubject(user: { id: string; email: string }, subjectId: string) {
  const me = await requireRole(user, ACADEMIC);
  if (['Teacher', 'Homeroom Teacher'].includes(me.role ?? '')) {
    const sub = await zite.subjects.findOne({ id: subjectId });
    if (one(sub?.teacher) !== me.id) throw new ZiteError('FORBIDDEN', 'You can only enter marks for your own subjects.');
  }
}

export const getMarksSheet = signedInFn({ method: 'GET', description: 'Students of a section with their marks for one exam and subject' })
  .validator(z.object({ examId: z.string(), sectionId: z.string(), subjectId: z.string() }))
  .handler(async ({ data, context }) => {
    await assertSubject(context.user, data.subjectId);
    const [students, marks] = await Promise.all([
      zite.students.findAll({ filters: { section: data.sectionId, status: 'Active' }, limit: 500, sort: [{ field: 'fullName', direction: 'asc' }] }),
      zite.marks.findAll({ filters: { exam: data.examId, subject: data.subjectId }, limit: 2000 }),
    ]);
    const map = new Map(marks.records.map(m => [one(m.student), m]));
    return students.records.map(s => ({
      studentId: s.id, name: s.fullName ?? '', admissionNumber: s.admissionNumber ?? 0,
      marks: map.get(s.id)?.marksObtained ?? null, remark: map.get(s.id)?.teacherRemark ?? '',
    }));
  });

export const saveMarks = signedInFn({ method: 'POST', description: 'Saves marks and remarks for one exam and subject' })
  .validator(z.object({ examId: z.string(), subjectId: z.string(), rows: z.array(z.object({ studentId: z.string(), marks: z.number().min(0).nullable(), remark: z.string() })) }))
  .handler(async ({ data, context }) => {
    await assertSubject(context.user, data.subjectId);
    const exam = await zite.exams.findOne({ id: data.examId });
    if (!exam) throw new ZiteError('NOT_FOUND', 'Exam not found');
    if (data.rows.some(r => r.marks != null && r.marks > (exam.totalMarks ?? 100))) throw new ZiteError('BAD_REQUEST', `Marks can't be more than ${exam.totalMarks ?? 100}.`);
    const existing = await zite.marks.findAll({ filters: { exam: data.examId, subject: data.subjectId }, limit: 2000 });
    const map = new Map(existing.records.map(m => [one(m.student), m]));
    const rows = data.rows.filter(r => r.marks != null || r.remark);
    await Promise.all(rows.filter(r => map.has(r.studentId)).map(r => zite.marks.update({ id: map.get(r.studentId)!.id, record: { marksObtained: r.marks, teacherRemark: r.remark } })));
    const creates = rows.filter(r => !map.has(r.studentId));
    for (let i = 0; i < creates.length; i += 100)
      await zite.marks.bulkCreate({ records: creates.slice(i, i + 100).map(r => ({ exam: data.examId, subject: data.subjectId, student: r.studentId, marksObtained: r.marks, teacherRemark: r.remark })) });
  });

/** Every subject mark for a section, for one exam or all exams of the session combined. */
export const getTabulation = signedInFn({ method: 'GET', description: 'Tabulation sheet of all subjects for a section' })
  .validator(z.object({ examId: z.string().nullable(), sectionId: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    const { rows } = await zite.sql({
      query: `SELECT ms."studentsId" AS sid, msb."subjectsId" AS subid, SUM(m."marksObtained") AS marks, SUM(e."totalMarks") AS total
        FROM "Marks" m JOIN "MarksStudents" ms ON ms."marksId"=m.id JOIN "MarksSubjects" msb ON msb."marksId"=m.id
        JOIN "ExamsMarks" em ON em."marksId"=m.id JOIN "Exams" e ON e.id=em."examsId"
        JOIN "SectionsStudents" ss ON ss."studentsId"=ms."studentsId"
        WHERE ss."sectionsId"=$1 ${data.examId ? 'AND e.id=$2' : ''} GROUP BY 1,2`,
      params: data.examId ? [data.sectionId, data.examId] : [data.sectionId],
    });
    const students = await zite.students.findAll({ filters: { section: data.sectionId, status: 'Active' }, limit: 500, sort: [{ field: 'fullName', direction: 'asc' }] });
    return {
      students: students.records.map(s => ({ id: s.id, name: s.fullName ?? '', admissionNumber: s.admissionNumber ?? 0, guardianName: s.guardianName ?? '' })),
      cells: rows.map(r => ({ studentId: String(r.sid), subjectId: String(r.subid), marks: Number(r.marks ?? 0), total: Number(r.total ?? 0) })),
    };
  });

// Grade scale
export const listGrades = signedInFn({ method: 'GET', description: 'The school grade scale' }).handler(async ({ context }) => {
  await requireRole(context.user, ALL);
  const { records } = await zite.gradeScale.findAll({ limit: 50 });
  return records.map(g => ({ id: g.id, grade: g.grade ?? '', minPercent: g.minPercent ?? 0, remark: g.remark ?? '' })).sort((a, b) => b.minPercent - a.minPercent);
});

export const saveGrade = signedInFn({ method: 'POST', description: 'Adds or edits a grade band' })
  .validator(z.object({ id: z.string().optional(), grade: z.string().min(1), minPercent: z.number().min(0).max(100), remark: z.string().default('') }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const record = { grade: data.grade, minPercent: data.minPercent, remark: data.remark };
    if (data.id) await zite.gradeScale.update({ id: data.id, record });
    else await zite.gradeScale.create({ record });
  });

export const deleteGrade = signedInFn({ method: 'POST', description: 'Removes a grade band' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    await zite.gradeScale.delete({ id: data.id });
  });

