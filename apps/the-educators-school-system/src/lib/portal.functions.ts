import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { codeFor, parseQuestions, same, studentCtx, WINDOW_MS } from './portal.server';
import { one, todayIso } from './util';

const has = (v: string | string[] | null | undefined, id: string | null) => !!id && [v ?? []].flat().includes(id);
const url = (a?: { url: string }[] | null) => a?.[0]?.url ?? null;

export const getPortalProfile = signedInFn({ method: 'GET', description: "The signed-in student's own profile and exam results" }).validator(z.object({ childId: z.string().optional() }))
  .handler(async ({ data, context }) => {
  const c = await studentCtx(context.user, data.childId);
  const s = c.student;
  const [cls, group, marks, exams, subjects] = await Promise.all([
    c.classId ? zite.classes.findOne({ id: c.classId }) : null,
    c.groupId ? zite.studentGroups.findOne({ id: c.groupId }) : null,
    zite.marks.findAll({ limit: 2000 }),
    zite.exams.findAll({ limit: 200 }),
    zite.subjects.findAll({ limit: 1000 }),
  ]);
  const mine = marks.records.filter(m => has(m.student, s.id));
  const results = exams.records.map(e => {
    const rows = mine.filter(m => has(m.exam, e.id));
    const total = e.totalMarks || 100;
    return {
      exam: e.examName ?? '', date: e.startDate ?? null,
      subjects: rows.map(m => ({ subject: subjects.records.find(x => has(m.subject, x.id) || x.id === one(m.subject))?.subjectName ?? '—', marks: m.marksObtained ?? 0, outOf: total, remark: m.teacherRemark ?? '' })),
    };
  }).filter(r => r.subjects.length);
  return {
    name: s.fullName ?? '', admissionNumber: s.admissionNumber ?? 0, email: s.studentEmail ?? context.user.email,
    photo: url(s.photo), gender: s.gender ?? '', dateOfBirth: s.dateOfBirth ?? null, admissionDate: s.admissionDate ?? null,
    guardianName: s.guardianName ?? '', guardianPhone: s.guardianPhone ?? '', address: s.address ?? '',
    className: cls?.className ?? '', sectionName: c.sectionName, groupName: group?.groupName ?? '', department: group?.department ?? '',
    status: s.status ?? 'Active', yearbookQuote: s.yearbookQuote ?? '', results,
  };
});

export const listPortalAnnouncements = signedInFn({ method: 'GET', description: "Notices addressed to everyone or to the student's class" }).validator(z.object({ childId: z.string().optional() }))
  .handler(async ({ data, context }) => {
  const c = await studentCtx(context.user, data.childId);
  const { records } = await zite.notices.findAll({ limit: 500, sort: [{ field: 'postedAt', direction: 'desc' }] });
  const today = todayIso();
  return records
    .filter(n => (n.audience === 'Everyone' || (n.audience === 'Class' && has(n.class, c.classId))) && (!n.expiresOn || n.expiresOn >= today))
    .map(n => ({ id: n.id, title: n.title ?? '', body: n.body ?? '', postedAt: n.postedAt ?? null, audience: n.audience ?? '' }));
});

export const getPortalGroup = signedInFn({ method: 'GET', description: "The student's group and its members" }).handler(async ({ context }) => {
  const c = await studentCtx(context.user);
  if (!c.groupId) return null;
  const [g, members] = await Promise.all([
    zite.studentGroups.findOne({ id: c.groupId }),
    zite.students.findAll({ limit: 2000 }),
  ]);
  if (!g) return null;
  const mentorId = one(g.mentor);
  const mentor = mentorId ? await zite.staff.findOne({ id: mentorId }) : null;
  return {
    name: g.groupName ?? '', department: g.department ?? '', description: g.description ?? '', mentor: mentor?.fullName ?? '',
    members: members.records.filter(m => has(m.studentGroup, c.groupId) && m.status === 'Active')
      .map(m => ({ id: m.id, name: m.fullName ?? '', admissionNumber: m.admissionNumber ?? 0, photo: url(m.photo), me: m.id === c.student.id })),
  };
});

async function myAssignments(user: Parameters<typeof studentCtx>[0], kind: 'Task' | 'Project', childId?: string) {
  const c = await studentCtx(user, childId);
  const [as, subs, staff] = await Promise.all([
    zite.assignments.findAll({ limit: 2000, sort: [{ field: 'dueDate', direction: 'desc' }] }),
    zite.submissions.findAll({ limit: 2000 }),
    zite.staff.findAll({ limit: 500 }),
  ]);
  const visible = as.records.filter(a => (a.kind ?? 'Task') === kind && (one(a.group) ? has(a.group, c.groupId) : has(a.class, c.classId)));
  const groupName = c.groupId ? (await zite.studentGroups.findOne({ id: c.groupId }))?.groupName ?? '' : '';
  return visible.map(a => {
    const sub = subs.records.find(x => has(x.assignment, a.id) && has(x.student, c.student.id));
    return {
      id: a.id, title: a.title ?? '', description: a.description ?? '', subject: a.subjectName ?? '', maxScore: a.maxScore ?? 100,
      dueDate: a.dueDate ?? null, open: a.submissionStatus !== 'Closed', attachment: url(a.attachment),
      by: staff.records.find(s => has(a.assignedBy, s.id))?.fullName ?? '', groupName: one(a.group) ? groupName : '',
      submission: sub ? { id: sub.id, title: sub.submissionTitle ?? '', answer: sub.answer ?? '', link: sub.link ?? '', files: (sub.files ?? []).map(f => ({ url: f.url, name: f.filename ?? 'File' })), status: sub.status ?? 'Submitted', score: sub.score ?? null, grade: sub.grade ?? '', feedback: sub.feedback ?? '', submittedAt: sub.submittedAt ?? null } : null,
    };
  });
}

export const listPortalTasks = signedInFn({ method: 'GET', description: "Tasks or projects set for the student's class or group, with their own submission" })
  .validator(z.object({ kind: z.enum(['Task', 'Project']), childId: z.string().optional() }))
  .handler(({ data, context }) => myAssignments(context.user, data.kind, data.childId));

export const submitAssignment = signedInFn({ method: 'POST', description: 'Submits or resubmits the student’s work for a task or project' })
  .validator(z.object({ assignmentId: z.string(), title: z.string().max(200).default(''), answer: z.string().max(20000).default(''), link: z.string().max(500).default(''), fileUrls: z.array(z.string().url()).max(10).default([]) }))
  .handler(async ({ data, context }) => {
    const c = await studentCtx(context.user);
    const a = await zite.assignments.findOne({ id: data.assignmentId });
    if (!a || !(one(a.group) ? has(a.group, c.groupId) : has(a.class, c.classId))) throw new ZiteError('NOT_FOUND', 'No such task');
    if (a.submissionStatus === 'Closed') throw new ZiteError('BAD_REQUEST', 'Submissions for this are closed.');
    if (!data.answer && !data.link && !data.fileUrls.length) throw new ZiteError('BAD_REQUEST', 'Add an answer, a link or a file.');
    const { records } = await zite.submissions.findAll({ limit: 2000 });
    const existing = records.find(x => has(x.assignment, a.id) && has(x.student, c.student.id));
    if (existing && (existing.status === 'Graded' || existing.status === 'Accepted')) throw new ZiteError('CONFLICT', 'This has already been reviewed.');
    const record = {
      submissionTitle: data.title || `${a.title ?? 'Task'} — ${c.student.fullName ?? ''}`,
      assignment: [a.id], student: [c.student.id], answer: data.answer || null, link: data.link || null,
      status: 'Submitted',
      ...(data.fileUrls.length ? { files: data.fileUrls.map(u => ({ url: u })) } : {}),
    };
    if (existing) await zite.submissions.update({ id: existing.id, record });
    else await zite.submissions.create({ record });
  });

export const getPortalGrades = signedInFn({ method: 'GET', description: "The student's grade breakdown across projects, exams, attendance and tasks" }).validator(z.object({ childId: z.string().optional() }))
  .handler(async ({ data, context }) => {
  const c = await studentCtx(context.user, data.childId);
  const [tasks, projects, attempts, quizzes, att] = await Promise.all([
    myAssignments(context.user, 'Task', data.childId),
    myAssignments(context.user, 'Project', data.childId),
    zite.quizAttempts.findAll({ limit: 2000 }),
    zite.quizzes.findAll({ limit: 500 }),
    zite.studentAttendance.findAll({ limit: 2000, sort: [{ field: 'date', direction: 'desc' }] }),
  ]);
  const pct = (items: { score: number | null; max: number }[]) => {
    const done = items.filter(i => i.score != null);
    if (!done.length) return 0;
    return done.reduce((s, i) => s + (i.score! / (i.max || 1)), 0) / done.length;
  };
  const graded = (list: typeof tasks) => list.map(t => ({ score: t.submission?.status === 'Graded' ? t.submission.score : null, max: t.maxScore }));
  const mine = attempts.records.filter(a => has(a.student, c.student.id));
  const examPct = (kind: string) => pct(mine.filter(a => quizzes.records.find(q => has(a.quiz, q.id))?.examKind === kind).map(a => ({ score: a.score ?? 0, max: a.maxScore || 1 })));
  const myAtt = att.records.filter(a => has(a.student, c.student.id));
  const present = myAtt.filter(a => a.status === 'Present' || a.status === 'Late').length;
  const attPct = myAtt.length ? present / myAtt.length : 0;
  const parts = [
    { key: 'project', label: 'Project', weight: 30, ratio: pct(graded(projects)) },
    { key: 'final', label: 'Final Exam', weight: 20, ratio: examPct('Final Exam') },
    { key: 'mid', label: 'Mid Exam', weight: 10, ratio: examPct('Mid Exam') },
    { key: 'attendance', label: 'Attendance', weight: 20, ratio: attPct },
    { key: 'tasks', label: 'Tasks', weight: 20, ratio: pct(graded(tasks)) },
  ].map(p => ({ ...p, score: Math.round(p.ratio * p.weight * 10) / 10 }));
  const submitted = tasks.filter(t => t.submission).length;
  return {
    overall: Math.round(parts.reduce((s, p) => s + p.score, 0) * 10) / 10,
    parts,
    taskProgress: { submitted, total: tasks.length },
    breakdown: [...projects, ...tasks].filter(t => t.submission).map(t => ({ id: t.id, title: t.title, feedback: t.submission!.feedback, score: t.submission!.score, max: t.maxScore, grade: t.submission!.grade, status: t.submission!.status, dueDate: t.dueDate })),
    quizResults: mine.map(a => ({ id: a.id, title: quizzes.records.find(q => has(a.quiz, q.id))?.title ?? 'Exam', score: a.score ?? 0, max: a.maxScore ?? 0 })),
  };
});

export const listPortalExams = signedInFn({ method: 'GET', description: 'Online exams and quizzes open to the student, with whether they have taken them' }).handler(async ({ context }) => {
  const c = await studentCtx(context.user);
  const [qs, attempts] = await Promise.all([zite.quizzes.findAll({ limit: 500 }), zite.quizAttempts.findAll({ limit: 2000 })]);
  return qs.records.filter(q => has(q.class, c.classId) && (q.examStatus === 'Open' || q.examStatus === 'Closed')).map(q => {
    const at = attempts.records.find(a => has(a.quiz, q.id) && has(a.student, c.student.id));
    return { id: q.id, title: q.title ?? '', kind: q.examKind ?? 'Quiz', subject: q.subjectName ?? '', minutes: q.durationMinutes ?? 30, questions: parseQuestions(q.questions).length, points: q.points ?? parseQuestions(q.questions).length, open: q.examStatus === 'Open', attempt: at ? { score: at.score ?? 0, max: at.maxScore ?? 0 } : null };
  });
});

async function examFor(user: Parameters<typeof studentCtx>[0], id: string) {
  const c = await studentCtx(user);
  const q = await zite.quizzes.findOne({ id });
  if (!q || !has(q.class, c.classId) || q.examStatus !== 'Open') throw new ZiteError('NOT_FOUND', 'This exam is not open.');
  const { records } = await zite.quizAttempts.findAll({ limit: 2000 });
  if (records.some(a => has(a.quiz, q.id) && has(a.student, c.student.id))) throw new ZiteError('CONFLICT', 'You have already taken this exam.');
  return { c, q, questions: parseQuestions(q.questions) };
}

export const getExamPaper = signedInFn({ method: 'GET', description: 'The questions of an open exam, without the answers' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { q, questions } = await examFor(context.user, data.id);
    return { id: q.id, title: q.title ?? '', kind: q.examKind ?? 'Quiz', minutes: q.durationMinutes ?? 30, points: q.points ?? questions.length, questions: questions.map(x => ({ q: x.q, options: x.options })) };
  });

export const submitExam = signedInFn({ method: 'POST', description: 'Marks and saves the student’s answers to an online exam' })
  .validator(z.object({ id: z.string(), answers: z.array(z.string().max(1000)).max(500) }))
  .handler(async ({ data, context }) => {
    const { c, q, questions } = await examFor(context.user, data.id);
    const max = q.points ?? questions.length;
    const per = questions.length ? max / questions.length : 0;
    const correct = questions.filter((x, i) => same(data.answers[i] ?? '', x.answer)).length;
    const score = Math.round(correct * per * 10) / 10;
    await zite.quizAttempts.create({ record: { attemptTitle: `${q.title} — ${c.student.fullName}`, quiz: [q.id], student: [c.student.id], answers: JSON.stringify(data.answers), score, maxScore: max } });
    return { score, max, correct, total: questions.length };
  });

export const getPortalAttendance = signedInFn({ method: 'GET', description: "The student's attendance records and totals" }).validator(z.object({ childId: z.string().optional() }))
  .handler(async ({ data, context }) => {
  const c = await studentCtx(context.user, data.childId);
  const { records } = await zite.studentAttendance.findAll({ limit: 2000, sort: [{ field: 'date', direction: 'desc' }] });
  const mine = records.filter(a => has(a.student, c.student.id)).map(a => ({ date: a.date ?? '', status: a.status ?? '' }));
  const count = (s: string) => mine.filter(a => a.status === s).length;
  const total = mine.filter(a => a.status !== 'Leave').length;
  return { days: mine, present: count('Present'), late: count('Late'), absent: count('Absent'), leave: count('Leave'), rate: total ? Math.round(((count('Present') + count('Late')) / total) * 100) : 0, total };
});

export const checkInAttendance = signedInFn({ method: 'POST', description: 'Checks the student in to a live QR attendance session' })
  .validator(z.object({ session: z.string(), code: z.string() }))
  .handler(async ({ data, context }) => {
    const c = await studentCtx(context.user);
    const s = await zite.attendanceSessions.findOne({ id: data.session });
    if (!s || !s.secret) throw new ZiteError('NOT_FOUND', 'This attendance code is not valid.');
    if (!has(s.class, c.classId)) throw new ZiteError('FORBIDDEN', 'This session is for another class.');
    const now = Date.now();
    const opens = s.opensAt ? new Date(s.opensAt).getTime() : 0;
    if (s.closesAt && now > new Date(s.closesAt).getTime()) throw new ZiteError('BAD_REQUEST', 'This session has closed.');
    const w = Math.floor(now / WINDOW_MS);
    const ok = (await Promise.all([codeFor(s.secret, w), codeFor(s.secret, w - 1)])).includes(data.code);
    if (!ok) throw new ZiteError('BAD_REQUEST', 'This code has expired — scan the current one.');
    const status = now - opens <= 15 * 60_000 ? 'Present' : 'Late';
    const date = s.sessionDate ?? todayIso();
    const { records } = await zite.studentAttendance.findAll({ filters: { date }, limit: 2000 });
    const existing = records.find(a => has(a.student, c.student.id));
    if (existing && (existing.status === 'Present' || existing.status === 'Late')) return { status: existing.status, already: true };
    const record = { date, student: [c.student.id], section: c.sectionId ? [c.sectionId] : [], status };
    if (existing) await zite.studentAttendance.update({ id: existing.id, record });
    else await zite.studentAttendance.create({ record });
    return { status, already: false };
  });

export const getYearbook = signedInFn({ method: 'GET', description: "The student's classmates with their photos and yearbook quotes" }).handler(async ({ context }) => {
  const c = await studentCtx(context.user);
  const [sections, students] = await Promise.all([zite.sections.findAll({ limit: 500 }), zite.students.findAll({ limit: 2000, sort: [{ field: 'fullName', direction: 'asc' }] })]);
  const secIds = sections.records.filter(s => has(s.class, c.classId)).map(s => s.id);
  const cls = c.classId ? await zite.classes.findOne({ id: c.classId }) : null;
  return {
    className: cls?.className ?? '',
    students: students.records.filter(s => s.status !== 'Transferred' && secIds.includes(one(s.section) ?? '')).map(s => ({
      id: s.id, name: s.fullName ?? '', photo: url(s.photo), quote: s.yearbookQuote ?? '', section: sections.records.find(x => x.id === one(s.section))?.sectionName ?? '', me: s.id === c.student.id,
    })),
  };
});

export const saveYearbookQuote = signedInFn({ method: 'POST', description: "Updates the student's own yearbook quote" })
  .validator(z.object({ quote: z.string().max(280) }))
  .handler(async ({ data, context }) => {
    const c = await studentCtx(context.user);
    await zite.students.update({ id: c.student.id, record: { yearbookQuote: data.quote } });
  });

export const listMyCertificates = signedInFn({ method: 'GET', description: 'Certificates issued to the signed-in student' }).validator(z.object({ childId: z.string().optional() }))
  .handler(async ({ data, context }) => {
  const c = await studentCtx(context.user, data.childId);
  const [certs, templates, settings] = await Promise.all([zite.issuedCertificates.findAll({ limit: 2000 }), zite.certificateTemplates.findAll({ limit: 200 }), zite.schoolSettings.findAll({ limit: 50 })]);
  const school = settings.records.find(r => r.settingKey === 'schoolName')?.value || 'The Educators';
  return {
    school, student: c.student.fullName ?? '',
    certificates: certs.records.filter(x => has(x.student, c.student.id)).map(x => {
      const t = templates.records.find(t => has(x.template, t.id));
      return { id: x.id, title: x.certificateTitle ?? '', heading: t?.heading || x.certificateTitle || 'Certificate', body: (t?.body ?? '').replaceAll('{name}', c.student.fullName ?? ''), notes: x.notes ?? '', issuedOn: x.issuedOn ?? null };
    }),
  };
});
