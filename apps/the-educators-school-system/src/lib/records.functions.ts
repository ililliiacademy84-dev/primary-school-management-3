import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, audit, ALL } from './access.server';
import { MODULES, MODULE_KEYS, type ModuleDef, type Row } from './modules';
import { one } from './util';

type Client = {
  findAll: (a: object) => Promise<{ records: Record<string, unknown>[] }>;
  create: (a: object) => Promise<{ id: string }>;
  update: (a: object) => Promise<unknown>;
  delete: (a: object) => Promise<unknown>;
};
const clientOf = (m: ModuleDef) => (zite as unknown as Record<string, Client>)[m.table];

const toRow = (m: ModuleDef, r: Record<string, unknown>): Row => {
  const out: Row = { id: String(r.id) };
  for (const f of m.fields) {
    const v = r[f.key];
    if (f.type === 'link') out[f.key] = one(v as string | string[] | undefined) ?? null;
    else if (f.type === 'file') out[f.key] = (v as { url: string }[] | undefined)?.[0]?.url ?? null;
    else if (f.type === 'bool') out[f.key] = v === true;
    else out[f.key] = (v as string | number | undefined) ?? null;
  }
  return out;
};

export const listModule = signedInFn({ method: 'GET', description: 'Lists the records of one school module, such as leave requests or salaries' })
  .validator(z.object({ module: z.enum(MODULE_KEYS) }))
  .handler(async ({ data, context }) => {
    const m: ModuleDef = MODULES[data.module];
    await requireRole(context.user, m.view);
    const { records } = await clientOf(m).findAll({ limit: 2000 });
    return records.map(r => toRow(m, r));
  });

export const saveModule = signedInFn({ method: 'POST', description: 'Creates or edits a record of one school module' })
  .validator(z.object({ module: z.enum(MODULE_KEYS), id: z.string().optional(), values: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])) }))
  .handler(async ({ data, context }) => {
    const m: ModuleDef = MODULES[data.module];
    await requireRole(context.user, m.edit);
    const record: Record<string, unknown> = {};
    for (const f of m.fields) {
      if (!(f.key in data.values)) continue;
      const v = data.values[f.key];
      const empty = v === null || v === '';
      if (f.required && empty) throw new ZiteError('BAD_REQUEST', `${f.label} is required.`);
      if (f.type === 'link') record[f.key] = empty ? [] : [String(v)];
      else if (f.type === 'file') { if (!empty) record[f.key] = [String(v)]; }
      else if (f.type === 'bool') record[f.key] = v === true || v === 'true';
      else if (f.type === 'number' || f.type === 'money') record[f.key] = empty ? null : Number(v);
      else record[f.key] = empty ? null : v;
    }
    const c = clientOf(m);
    if (data.id) await c.update({ id: data.id, record });
    const id = data.id ?? (await c.create({ record })).id;
    await audit(context.user, data.id ? 'update' : 'create', m.title, id);
    return { id };
  });

export const deleteModule = signedInFn({ method: 'POST', description: 'Deletes a record of one school module' })
  .validator(z.object({ module: z.enum(MODULE_KEYS), id: z.string() }))
  .handler(async ({ data, context }) => {
    const m: ModuleDef = MODULES[data.module];
    await requireRole(context.user, m.edit);
    await clientOf(m).delete({ id: data.id });
    await audit(context.user, 'delete', m.title, data.id);
  });

export const getLookups = signedInFn({ method: 'GET', description: 'Names of staff, students, classes, exams, routes and campuses for pickers' }).handler(async ({ context }) => {
  await requireRole(context.user, ALL);
  const q = (sql: string) => zite.sql({ query: sql }).then(r => r.rows.map(x => ({ id: String(x.id), label: String(x.label ?? '') })));
  const [staff, students, classes, exams, routes, campuses, groups, templates] = await Promise.all([
    q(`SELECT id, "fullName" AS label FROM "Staff" ORDER BY 2`),
    q(`SELECT id, "fullName" || ' #' || "admissionNumber" AS label FROM "Students" WHERE "status"='Active' ORDER BY 2 LIMIT 3000`),
    q(`SELECT id, "className" AS label FROM "Classes" ORDER BY "order"`),
    q(`SELECT id, "examName" AS label FROM "Exams" ORDER BY "startDate" DESC NULLS LAST`),
    q(`SELECT id, "routeName" AS label FROM "TransportRoutes" ORDER BY 2`),
    q(`SELECT id, "campusName" AS label FROM "Campuses" ORDER BY 2`),
    q(`SELECT id, "groupName" AS label FROM "StudentGroups" ORDER BY 2`),
    q(`SELECT id, "templateName" AS label FROM "CertificateTemplates" ORDER BY 2`),
  ]);
  return { staff, students, classes, exams, routes, campuses, groups, templates };
});
