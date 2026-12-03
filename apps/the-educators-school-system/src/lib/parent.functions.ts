import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { notify } from './access.server';
import { childrenOf, requireChild } from './portal.server';
import { one, todayIso } from './util';

const has = (v: string | string[] | null | undefined, id: string) => [v ?? []].flat().includes(id);

export const listMyChildren = signedInFn({ method: 'GET', description: "The signed-in parent's children with attendance and fee summaries" }).handler(async ({ context }) => {
  const kids = await childrenOf(context.user);
  if (!kids.length) return [];
  const [sections, classes, att, inv, pays] = await Promise.all([
    zite.sections.findAll({ limit: 500 }), zite.classes.findAll({ limit: 200 }),
    zite.studentAttendance.findAll({ limit: 2000, sort: [{ field: 'date', direction: 'desc' }] }),
    zite.feeInvoices.findAll({ limit: 2000 }), zite.payments.findAll({ limit: 2000 }),
  ]);
  return kids.map(k => {
    const sec = sections.records.find(s => s.id === one(k.section));
    const cls = classes.records.find(c => c.id === one(sec?.class));
    const a = att.records.filter(r => has(r.student, k.id));
    const counted = a.filter(r => r.status !== 'Leave');
    const invs = inv.records.filter(i => has(i.student, k.id) && i.status !== 'Deleted');
    const due = invs.reduce((s, i) => s + (i.amount ?? 0) - (i.discount ?? 0) + (i.lateFee ?? 0), 0);
    const paid = pays.records.filter(p => invs.some(i => has(p.invoice, i.id))).reduce((s, p) => s + (p.amount ?? 0), 0);
    return {
      id: k.id, name: k.fullName ?? '', admissionNumber: k.admissionNumber ?? 0, photo: k.photo?.[0]?.url ?? null,
      className: cls?.className ?? '', sectionName: sec?.sectionName ?? '', status: k.status ?? 'Active',
      attendanceRate: counted.length ? Math.round((counted.filter(r => r.status === 'Present' || r.status === 'Late').length / counted.length) * 100) : 0,
      today: a.find(r => r.date === todayIso())?.status ?? null,
      balance: Math.max(0, due - paid),
    };
  });
});

export const getChildFees = signedInFn({ method: 'GET', description: "A child's fee invoices and payments, for their parent" })
  .validator(z.object({ childId: z.string() }))
  .handler(async ({ data, context }) => {
    const child = await requireChild(context.user, data.childId);
    const [inv, pays] = await Promise.all([zite.feeInvoices.findAll({ limit: 2000, sort: [{ field: 'feeMonth', direction: 'desc' }] }), zite.payments.findAll({ limit: 2000 })]);
    return inv.records.filter(i => has(i.student, child.id) && i.status !== 'Deleted').map(i => {
      const p = pays.records.filter(x => has(x.invoice, i.id));
      const total = (i.amount ?? 0) - (i.discount ?? 0) + (i.lateFee ?? 0);
      const paid = p.reduce((s, x) => s + (x.amount ?? 0), 0);
      return { id: i.id, number: i.invoiceNumber ?? 0, month: i.feeMonth ?? null, due: i.dueDate ?? null, total, paid, balance: Math.max(0, total - paid), status: i.status ?? 'Unpaid', payments: p.map(x => ({ id: x.id, date: x.paymentDate ?? null, amount: x.amount ?? 0, method: x.method ?? '' })) };
    });
  });

export const listParentRequests = signedInFn({ method: 'GET', description: "The parent's own messages to the school and leave requests for their children" }).handler(async ({ context }) => {
  const kids = await childrenOf(context.user);
  const ids = kids.map(k => k.id);
  const email = context.user.email.toLowerCase();
  const [msgs, leave] = await Promise.all([zite.feedbackMessages.findAll({ limit: 2000 }), zite.leaveRequests.findAll({ limit: 2000 })]);
  const name = (id?: string) => kids.find(k => k.id === id)?.fullName ?? '';
  return {
    messages: msgs.records.filter(m => (m.senderEmail ?? '').toLowerCase() === email).map(m => ({ id: m.id, subject: m.subject ?? '', message: m.message ?? '', status: m.status ?? 'Open', response: m.response ?? '', child: name(one(m.student)) })),
    leave: leave.records.filter(l => ids.includes(one(l.student) ?? '')).map(l => ({ id: l.id, reason: l.reason ?? '', from: l.fromDate ?? null, to: l.toDate ?? null, status: l.status ?? 'Pending', child: name(one(l.student)) })),
  };
});

export const sendParentMessage = signedInFn({ method: 'POST', description: 'Sends a complaint or message from a parent to the school office' })
  .validator(z.object({ childId: z.string(), subject: z.string().min(3).max(200), message: z.string().min(5).max(5000) }))
  .handler(async ({ data, context }) => {
    const child = await requireChild(context.user, data.childId);
    await zite.feedbackMessages.create({ record: { subject: data.subject, kind: 'Parent Complaint', senderName: child.guardianName || context.user.name || '', senderPhone: child.guardianPhone ?? null, senderEmail: context.user.email.toLowerCase(), message: data.message, status: 'Open', response: null, student: [child.id] } });
    await notify({ title: 'New parent message', message: `${data.subject} — about ${child.fullName}`, category: 'Complaint', roles: ['Super Admin', 'School Director', 'Registrar'], link: '/leave' });
  });

export const requestChildLeave = signedInFn({ method: 'POST', description: 'A parent asks for leave for their child' })
  .validator(z.object({ childId: z.string(), reason: z.string().min(3).max(500), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    const child = await requireChild(context.user, data.childId);
    if (data.to < data.from) throw new ZiteError('BAD_REQUEST', 'The end date is before the start date.');
    await zite.leaveRequests.create({ record: { reason: data.reason, applicantType: 'Student', student: [child.id], fromDate: data.from, toDate: data.to, status: 'Pending', notes: `Requested by parent (${context.user.email})`, staffMember: [] } });
    await notify({ title: 'Leave request from a parent', message: `${child.fullName}: ${data.reason}`, category: 'Leave', roles: ['Super Admin', 'School Director', 'Registrar'], link: '/leave' });
  });
