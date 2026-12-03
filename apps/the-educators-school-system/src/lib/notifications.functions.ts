import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ALL, LEADERS, HEALTH, notify } from './access.server';
import { todayIso } from './util';
import type { Role } from './util';

/** Health follow-ups that fall due post one reminder each, the first time a health officer checks notifications. */
async function raiseDueFollowUps() {
  const today = todayIso();
  const [due, existing] = await Promise.all([
    zite.sql({
      query: `SELECT h.id, h."title", s."fullName" FROM "HealthRecords" h
        LEFT JOIN "HealthRecordsStudents" l ON l."healthRecordsId" = h.id LEFT JOIN "Students" s ON s.id = l."studentsId"
        WHERE h."followUpDate" IS NOT NULL AND h."followUpDate" <= $1::date AND COALESCE(h."followUpDone", false) = false LIMIT 100`,
      params: [today],
    }),
    zite.sql({ query: `SELECT "link" FROM "Notifications" WHERE "category" = 'Health' AND "link" LIKE '/health#%'` }),
  ]);
  const seen = new Set(existing.rows.map(r => String(r.link)));
  await Promise.all(due.rows.filter(r => !seen.has(`/health#${r.id}`)).map(r => notify({
    title: 'Health follow-up due', message: `${r.fullName ?? 'A student'}: ${r.title ?? 'follow-up'} is due.`,
    category: 'Health', roles: HEALTH, link: `/health#${r.id}`,
  })));
}

export const listMyNotifications = signedInFn({ method: 'GET', description: "Notifications for the signed-in person's role" }).handler(async ({ context }) => {
  const me = await requireRole(context.user, ALL);
  if (HEALTH.includes(me.role as Role)) await raiseDueFollowUps();
  const { rows } = await zite.sql({
    query: `SELECT n.id, n."title", n."message", n."category", n."link", n."createdAt", COALESCE(n."readBy", '[]'::jsonb) ? $2 AS read
      FROM "Notifications" n WHERE n."roles" ? $1 ORDER BY n."createdAt" DESC LIMIT 50`,
    params: [me.role, context.user.id],
  });
  return rows.map(r => ({
    id: String(r.id), title: String(r.title ?? ''), message: String(r.message ?? ''), category: String(r.category ?? ''),
    link: String(r.link ?? ''), createdAt: r.createdAt ? String(r.createdAt) : null, read: Boolean(r.read),
  }));
});

export const markNotificationsRead = signedInFn({ method: 'POST', description: 'Marks notifications as read for the signed-in person' })
  .validator(z.object({ ids: z.array(z.string()).min(1).max(100) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ALL);
    await Promise.all(data.ids.map(async id => {
      const n = await zite.notifications.findOne({ id });
      if (!n) return;
      const readers = [n.readBy ?? []].flat();
      if (!readers.includes(context.user.id)) await zite.notifications.update({ id, record: { readBy: [...readers, context.user.id] } });
    }));
  });

export const postAnnouncement = signedInFn({ method: 'POST', description: 'Sends an administrative announcement to chosen roles' })
  .validator(z.object({ title: z.string().min(3), message: z.string().min(3), roles: z.array(z.string()).min(1) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, LEADERS);
    await notify({ title: data.title, message: data.message, category: 'Announcement', roles: data.roles as Role[] });
  });
