import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, PLAY, audit, notify } from './access.server';
import { one } from './util';

const time = z.string().regex(/^\d{2}:\d{2}$/, { error: 'Use HH:MM' });
const playInput = z.object({
  activity: z.string().min(2),
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: time,
  endTime: time,
  sectionId: z.string().min(1),
  supervisorId: z.string().min(1),
  description: z.string().max(3000).default(''),
});

export const listPlayground = signedInFn({ method: 'GET', description: 'Playground schedules and records for a month' })
  .validator(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, PLAY);
    const { records } = await zite.playgroundSchedules.findAll({ limit: 1000, sort: [{ field: 'activityDate', direction: 'asc' }] });
    return records
      .filter(r => (r.activityDate ?? '').startsWith(data.month))
      .map(r => ({
        id: r.id, activity: r.activity ?? '', activityDate: r.activityDate?.slice(0, 10) ?? '', startTime: r.startTime ?? '', endTime: r.endTime ?? '',
        sectionId: one(r.section) ?? '', supervisorId: one(r.supervisor) ?? '', description: r.description ?? '',
        status: (r.status ?? 'Scheduled') as 'Scheduled' | 'Completed' | 'Cancelled', participants: r.participants ?? 0, incidentNotes: r.incidentNotes ?? '',
        mine: one(r.supervisor) === me.id,
      }));
  });

async function assertNoClash(d: z.infer<typeof playInput>, id?: string) {
  if (d.endTime <= d.startTime) throw new ZiteError('BAD_REQUEST', 'End time must be after start time.');
  const { records } = await zite.playgroundSchedules.findAll({ filters: { activityDate: d.activityDate }, limit: 200 });
  const clash = records.find(r => r.id !== id && r.status !== 'Cancelled' && (r.startTime ?? '') < d.endTime && d.startTime < (r.endTime ?? ''));
  if (clash) throw new ZiteError('CONFLICT', `The playground is already booked ${clash.startTime}–${clash.endTime} for “${clash.activity}”.`);
}

export const savePlayground = signedInFn({ method: 'POST', description: 'Creates or edits a playground schedule' })
  .validator(playInput.extend({ id: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, PLAY);
    if (['Teacher', 'Homeroom Teacher'].includes(me.role ?? '') && data.supervisorId !== me.id) throw new ZiteError('FORBIDDEN', 'Teachers can only schedule activities they supervise.');
    await assertNoClash(data, data.id);
    const record = {
      activity: data.activity, activityDate: data.activityDate, startTime: data.startTime, endTime: data.endTime,
      section: data.sectionId, supervisor: data.supervisorId, description: data.description,
    };
    const saved = data.id ? await zite.playgroundSchedules.update({ id: data.id, record }) : await zite.playgroundSchedules.create({ record: { ...record, status: 'Scheduled' } });
    await Promise.all([
      audit(context.user, data.id ? 'update' : 'create', 'Playground Schedule', saved.id, data.activity),
      notify({ title: data.id ? 'Playground schedule updated' : 'New playground activity', message: `${data.activity} on ${data.activityDate}, ${data.startTime}–${data.endTime}`, category: 'Playground', roles: ['Super Admin', 'School Director', 'Teacher', 'Health Officer'], link: '/playground' }),
    ]);
  });

export const recordPlayground = signedInFn({ method: 'POST', description: 'Records completion, participation and incidents of an activity' })
  .validator(z.object({ id: z.string(), status: z.enum(['Scheduled', 'Completed', 'Cancelled']), participants: z.number().int().min(0), incidentNotes: z.string().max(3000).default('') }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, PLAY);
    const r = await zite.playgroundSchedules.findOne({ id: data.id });
    if (!r) throw new ZiteError('NOT_FOUND', 'Activity not found');
    if (['Teacher', 'Homeroom Teacher'].includes(me.role ?? '') && one(r.supervisor) !== me.id) throw new ZiteError('FORBIDDEN', 'Only the supervising teacher can record this activity.');
    await zite.playgroundSchedules.update({ id: data.id, record: { status: data.status, participants: data.participants, incidentNotes: data.incidentNotes } });
    await audit(context.user, `record: ${data.status}`, 'Playground Schedule', data.id, data.incidentNotes);
    if (data.incidentNotes.trim())
      await notify({ title: 'Playground incident reported', message: `${r.activity}: ${data.incidentNotes.slice(0, 140)}`, category: 'Playground', roles: ['Super Admin', 'School Director', 'Health Officer'], link: '/playground' });
  });

export const deletePlayground = signedInFn({ method: 'POST', description: 'Deletes a playground schedule' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const me = await requireRole(context.user, PLAY);
    const r = await zite.playgroundSchedules.findOne({ id: data.id });
    if (!r) return;
    if (['Teacher', 'Homeroom Teacher'].includes(me.role ?? '') && one(r.supervisor) !== me.id) throw new ZiteError('FORBIDDEN', 'Only the supervising teacher can delete this activity.');
    await zite.playgroundSchedules.delete({ id: data.id });
    await audit(context.user, 'delete', 'Playground Schedule', data.id, r.activity ?? '');
  });
