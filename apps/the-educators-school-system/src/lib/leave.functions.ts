// Leave self-service and review, ported from Project 2 (requests.functions) on top of Project 1's Leave module.
import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { audit, notify, requireRole, ALL } from './access.server';
import { one } from './util';

const APPROVERS = ['Super Admin', 'School Director', 'Registrar'] as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const listMyLeave = signedInFn({ method: 'GET', description: "The signed-in staff member's own leave requests" }).handler(async ({ context }) => {
  const me = await requireRole(context.user, ALL);
  const { records } = await zite.leaveRequests.findAll({ filters: { staffMember: me.id }, sort: [{ field: 'fromDate', direction: 'desc' }], limit: 200 });
  return records.map(r => ({ id: r.id, reason: r.reason ?? '', type: r.leaveType ?? '', from: r.fromDate ?? '', to: r.toDate ?? '', status: r.status ?? 'Pending', reviewNote: r.reviewNote ?? '' }));
});

export const requestMyLeave = signedInFn({ method: 'POST', description: 'A staff member applies for their own leave' })
  .validator(z.object({ type: z.enum(['Sick', 'Casual', 'Family', 'Other']), from: date, to: date, reason: z.string().trim().min(3).max(500) }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ALL);
    if (data.to < data.from) throw new ZiteError('BAD_REQUEST', 'End date is before start date');
    const r = await zite.leaveRequests.create({
      record: { reason: data.reason, applicantType: 'Staff', staffMember: [me.id], leaveType: data.type, fromDate: data.from, toDate: data.to, status: 'Pending', requestedBy: context.user.id },
    });
    await Promise.all([
      audit(context.user, 'request leave', 'Leave', r.id, `${data.from} → ${data.to}`),
      notify({ title: 'New leave request', message: `${me.fullName ?? ''}: ${data.type} leave ${data.from} → ${data.to}`, category: 'Announcement', roles: [...APPROVERS], link: '/leave' }),
    ]);
  });

export const cancelMyLeave = signedInFn({ method: 'POST', description: 'Withdraw your own pending leave request' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ALL);
    const r = await zite.leaveRequests.findOne({ id: data.id });
    if (!r || one(r.staffMember) !== me.id) throw new ZiteError('NOT_FOUND', 'No such leave request');
    if (r.status !== 'Pending') throw new ZiteError('CONFLICT', 'Only pending requests can be withdrawn');
    await zite.leaveRequests.delete({ id: r.id });
    await audit(context.user, 'withdraw leave', 'Leave', r.id);
  });

export const reviewLeave = signedInFn({ method: 'POST', description: 'Approve or reject a leave request with a note' })
  .validator(z.object({ id: z.string(), status: z.enum(['Approved', 'Rejected']), note: z.string().max(500) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, [...APPROVERS]);
    const r = await zite.leaveRequests.findOne({ id: data.id });
    if (!r) throw new ZiteError('NOT_FOUND', 'No such leave request');
    await zite.leaveRequests.update({ id: r.id, record: { status: data.status, reviewNote: data.note } });
    await audit(context.user, `leave ${data.status}`, 'Leave', r.id, data.note);
  });
