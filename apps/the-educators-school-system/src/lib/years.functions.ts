import { z } from 'zod';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, ADMIN, ALL, audit } from './access.server';

export const listYears = signedInFn({ method: 'GET', description: 'Academic years of the school' }).handler(async ({ context }) => {
  await requireRole(context.user, ALL);
  const { records } = await zite.academicYears.findAll({ limit: 100, sort: [{ field: 'startDate', direction: 'desc' }] });
  return records.map(y => ({ id: y.id, name: y.yearName ?? '', startDate: y.startDate ?? null, endDate: y.endDate ?? null, isCurrent: !!y.isCurrent }));
});

export const saveYear = signedInFn({ method: 'POST', description: 'Adds or edits an academic year; making one current also sets the session' })
  .validator(z.object({ id: z.string().optional(), name: z.string().min(4), startDate: z.string(), endDate: z.string(), isCurrent: z.boolean() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    if (data.endDate <= data.startDate) throw new Error('The end date must be after the start date.');
    const record = { yearName: data.name, startDate: data.startDate, endDate: data.endDate, isCurrent: data.isCurrent };
    const saved = data.id ? await zite.academicYears.update({ id: data.id, record }) : await zite.academicYears.create({ record });
    if (data.isCurrent) {
      const { records } = await zite.academicYears.findAll({ filters: { isCurrent: true }, limit: 100 });
      await Promise.all(records.filter(r => r.id !== saved.id).map(r => zite.academicYears.update({ id: r.id, record: { isCurrent: false } })));
      await zite.schoolSettings.bulkCreate({ records: [{ settingKey: 'session', value: data.name }], matchOn: ['settingKey'] });
    }
    await audit(context.user, data.id ? 'update' : 'create', 'Academic Year', saved.id, data.name);
  });

export const deleteYear = signedInFn({ method: 'POST', description: 'Deletes an academic year' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ADMIN);
    await zite.academicYears.delete({ id: data.id });
    await audit(context.user, 'delete', 'Academic Year', data.id);
  });
