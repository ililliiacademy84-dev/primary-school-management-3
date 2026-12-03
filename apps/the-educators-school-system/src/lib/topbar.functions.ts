import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getStaffFor } from './access.server';

export const getTopbarCounts = signedInFn({ method: 'GET', description: 'Counts of pending items shown as badges in the staff top bar' })
  .handler(async ({ context }) => {
    const staff = await getStaffFor(context.user);
    if (!staff) return { inquiries: 0, leave: 0, messages: 0, notices: 0, campuses: [] as string[] };
    const [inq, leave, msgs, notices, campuses] = await Promise.all([
      zite.admissionInquiries.findAll({ filters: { status: 'New' }, limit: 500 }),
      zite.leaveRequests.findAll({ filters: { status: 'Pending' }, limit: 500 }),
      zite.feedbackMessages.findAll({ filters: { status: 'Open' }, limit: 500 }),
      zite.notices.findAll({ limit: 500 }),
      zite.campuses.findAll({ limit: 50 }),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    return {
      inquiries: inq.records.length,
      leave: leave.records.length,
      messages: msgs.records.length,
      notices: notices.records.filter(n => !n.expiresOn || n.expiresOn >= today).length,
      campuses: campuses.records.map(c => c.campusName ?? '').filter(Boolean),
    };
  });
