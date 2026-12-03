import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ADMIN } from './access.server';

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
