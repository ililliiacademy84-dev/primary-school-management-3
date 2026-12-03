import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { audit, requireRole, ADMIN } from './access.server';

export const listAppUsers = signedInFn({ method: 'GET', description: 'Everyone who has signed in, with the role the school gives them' })
  .validator(z.object({ offset: z.number().int().min(0).default(0) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const [users, staff, students] = await Promise.all([
      zite.auth.findAllUsers({ sort: [{ field: 'email', direction: 'asc' }], limit: 100, offset: data.offset }),
      zite.staff.findAll({ limit: 1000 }),
      zite.students.findAll({ limit: 3000 }),
    ]);
    const lc = (s?: string | null) => (s ?? '').toLowerCase();
    return {
      total: users.total, hasMore: users.hasMore,
      users: users.records.map(u => {
        const e = lc(u.email);
        const st = staff.records.find(s => lc(s.email) === e);
        const stu = students.records.find(s => lc(s.studentEmail) === e);
        const kids = students.records.filter(s => lc(s.guardianEmail) === e);
        const role = st ? (st.active === false ? `${st.role} (inactive)` : st.role ?? 'Staff') : stu ? 'Student' : kids.length ? 'Parent' : 'No access';
        return { id: u.id, name: u.name ?? '', email: u.email ?? '', role, detail: stu ? stu.fullName ?? '' : kids.map(k => k.fullName).join(', ') };
      }),
    };
  });

/** Every known account (signed-in users plus staff, student and parent emails on file) with its Control Center status. */
export const listControlAccounts = signedInFn({ method: 'GET', description: 'All school accounts with their enable/disable/suspend status' })
  .handler(async ({ context }) => {
    await requireRole(context.user, ADMIN);
    const [users, staff, students, controls] = await Promise.all([
      zite.auth.findAllUsers({ limit: 2000 }),
      zite.staff.findAll({ limit: 2000 }),
      zite.students.findAll({ limit: 2000 }),
      zite.accountControls.findAll({ limit: 2000 }),
    ]);
    const lc = (s?: string | null) => (s ?? '').trim().toLowerCase();
    const map = new Map<string, { email: string; name: string; type: string; role: string; staffId: string | null; signedUp: boolean; lastSeen: string | null }>();
    const put = (email: string, v: Partial<{ name: string; type: string; role: string; staffId: string | null }>) => {
      if (!email) return;
      const cur = map.get(email) ?? { email, name: '', type: '', role: '', staffId: null, signedUp: false, lastSeen: null };
      map.set(email, { ...cur, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== '')) });
    };
    for (const s of staff.records) put(lc(s.email), { name: s.fullName ?? '', type: 'Staff', role: s.active === false ? `${s.role} (inactive)` : s.role ?? 'Staff', staffId: s.id });
    for (const s of students.records) {
      if (s.studentEmail && !map.get(lc(s.studentEmail))?.type) put(lc(s.studentEmail), { name: s.fullName ?? '', type: 'Student', role: 'Student' });
      if (s.guardianEmail && !map.get(lc(s.guardianEmail))?.type) put(lc(s.guardianEmail), { name: s.guardianName ?? '', type: 'Parent', role: 'Parent' });
    }
    for (const u of users.records) {
      const e = lc(u.email);
      put(e, { name: map.get(e)?.name || u.name || '', type: map.get(e)?.type || 'No role', role: map.get(e)?.role || 'No access' });
      const cur = map.get(e)!;
      cur.signedUp = true;
    }
    const ctl = new Map(controls.records.map(c => [lc(c.email), c]));
    return [...map.values()].map(a => {
      const c = ctl.get(a.email);
      return { ...a, status: c?.status ?? 'Active', until: c?.suspendedUntil ?? null, reason: c?.reason ?? '', changedBy: c?.changedBy ?? '', changedAt: c?.changedAt ?? null, self: a.email === lc(context.user.email) };
    }).sort((x, y) => x.email.localeCompare(y.email));
  });

export const setAccountStatus = signedInFn({ method: 'POST', description: 'Enables, disables, suspends or locks one or more accounts' })
  .validator(z.object({
    emails: z.array(z.string().email()).min(1).max(500),
    status: z.enum(['Active', 'Disabled', 'Suspended', 'Locked']),
    until: z.string().nullable().optional(),
    reason: z.string().max(1000).optional(),
  }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    const emails = [...new Set(data.emails.map(e => e.toLowerCase()))];
    if (data.status !== 'Active' && emails.includes(context.user.email.toLowerCase())) throw new ZiteError('BAD_REQUEST', 'You cannot block your own account.');
    if (data.status === 'Suspended' && !data.until) throw new ZiteError('BAD_REQUEST', 'Pick the date the suspension ends.');
    for (let i = 0; i < emails.length; i += 100) {
      await zite.accountControls.bulkCreate({
        matchOn: ['email'],
        records: emails.slice(i, i + 100).map(email => ({
          email, status: data.status, suspendedUntil: data.status === 'Suspended' ? data.until ?? undefined : undefined,
          reason: data.reason ?? '', changedBy: context.user.email,
        })),
      });
    }
    await audit(context.user, `Account ${data.status}`, 'Account Controls', emails.join(', ').slice(0, 200), data.reason ?? '');
    return { count: emails.length };
  });

export const setStaffRoleAccess = signedInFn({ method: 'POST', description: "Changes a staff member's role or turns their staff access on/off" })
  .validator(z.object({ staffId: z.string(), role: z.string().optional(), active: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, ADMIN);
    if (data.staffId === me.id && (data.active === false || (data.role && data.role !== 'Super Admin'))) throw new ZiteError('BAD_REQUEST', 'You cannot remove your own Super Admin access.');
    await zite.staff.update({ id: data.staffId, record: { ...(data.role ? { role: data.role } : {}), ...(data.active !== undefined ? { active: data.active } : {}) } });
    await audit(context.user, 'Role/access change', 'Staff', data.staffId, JSON.stringify(data));
  });
