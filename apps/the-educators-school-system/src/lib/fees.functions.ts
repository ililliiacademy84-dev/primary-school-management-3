import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, OFFICE, audit } from './access.server';
import { one, todayIso } from './util';

const INVOICE_SQL = `SELECT i.id, i."invoiceNumber", i."feeMonth", i."dueDate", i."amount", i."discount", i."lateFee", i."status",
  s.id AS sid, s."fullName", s."admissionNumber", s."familyCode", s."guardianName", ss."sectionsId" AS secid,
  COALESCE((SELECT SUM(p."amount") FROM "FeeInvoicesPayments" l JOIN "Payments" p ON p.id=l."paymentsId" WHERE l."feeInvoicesId"=i.id),0) AS paid,
  (SELECT string_agg(ft."feeName", ', ') FROM "FeeInvoicesFeeTypes" lf JOIN "FeeTypes" ft ON ft.id=lf."feeTypesId" WHERE lf."feeInvoicesId"=i.id) AS types
  FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id JOIN "Students" s ON s.id=ls."studentsId"
  LEFT JOIN "SectionsStudents" ss ON ss."studentsId"=s.id`;

const mapInvoice = (r: Record<string, unknown>) => {
  const net = Number(r.amount ?? 0) - Number(r.discount ?? 0) + Number(r.lateFee ?? 0);
  const paid = Number(r.paid ?? 0);
  return {
    id: String(r.id), number: Number(r.invoiceNumber ?? 0), month: String(r.feeMonth ?? ''), dueDate: r.dueDate ? String(r.dueDate) : null,
    amount: Number(r.amount ?? 0), discount: Number(r.discount ?? 0), lateFee: Number(r.lateFee ?? 0), net, paid, balance: Math.max(net - paid, 0),
    status: String(r.status ?? 'Unpaid'), studentId: String(r.sid), studentName: String(r.fullName ?? ''),
    admissionNumber: Number(r.admissionNumber ?? 0), familyCode: String(r.familyCode ?? ''), guardianName: String(r.guardianName ?? ''),
    sectionId: r.secid ? String(r.secid) : '', types: String(r.types ?? ''),
  };
};
export type InvoiceView = ReturnType<typeof mapInvoice>;

export const listInvoices = signedInFn({ method: 'GET', description: 'Fee invoices with what has been paid' })
  .validator(z.object({ month: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const { rows } = await zite.sql({
      query: `${INVOICE_SQL} WHERE i."status" <> 'Deleted' ${data.month ? `AND i."feeMonth" >= $1::date AND i."feeMonth" < ($1::date + interval '1 month')` : ''} ORDER BY i."invoiceNumber" DESC LIMIT 2000`,
      params: data.month ? [`${data.month}-01`] : [],
    });
    return rows.map(mapInvoice);
  });

export const listDeletedInvoices = signedInFn({ method: 'GET', description: 'Fee invoices that were deleted' }).handler(async ({ context }) => {
  await requireRole(context.user, OFFICE);
  const { rows } = await zite.sql({ query: `${INVOICE_SQL} WHERE i."status" = 'Deleted' ORDER BY i."invoiceNumber" DESC LIMIT 500` });
  return rows.map(mapInvoice);
});

export const getVoucher = signedInFn({ method: 'GET', description: 'Invoices for a printable student or family fee voucher' })
  .validator(z.object({ invoiceId: z.string().optional(), family: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    if (data.invoiceId) {
      const { rows } = await zite.sql({ query: `${INVOICE_SQL} WHERE i.id = $1`, params: [data.invoiceId] });
      return rows.map(mapInvoice);
    }
    if (!data.family) return [];
    const { rows } = await zite.sql({
      query: `${INVOICE_SQL} WHERE s."familyCode" = $1 AND i."status" IN ('Unpaid','Partial') ORDER BY s."fullName", i."feeMonth"`,
      params: [data.family],
    });
    return rows.map(mapInvoice);
  });

export const generateFees = signedInFn({ method: 'POST', description: 'Creates monthly fee invoices for every active student of chosen classes' })
  .validator(z.object({ classIds: z.array(z.string()).min(1), month: z.string().regex(/^\d{4}-\d{2}$/), feeTypeIds: z.array(z.string()), dueDay: z.number().min(1).max(28) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const monthStart = `${data.month}-01`;
    const [classes, sections, types, existing] = await Promise.all([
      zite.classes.findAll({ limit: 200 }),
      zite.sections.findAll({ filters: { class: { in: data.classIds } }, limit: 500 }),
      zite.feeTypes.findAll({ limit: 100 }),
      zite.sql({
        query: `SELECT ls."studentsId" AS sid FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id WHERE i."status" <> 'Deleted' AND i."feeMonth" >= $1::date AND i."feeMonth" < ($1::date + interval '1 month')`,
        params: [monthStart],
      }),
    ]);
    const billed = new Set(existing.rows.map(r => String(r.sid)));
    const feeOf = new Map(classes.records.map(c => [c.id, c.monthlyFee ?? 0]));
    const secClass = new Map(sections.records.map(s => [s.id, one(s.class) ?? '']));
    const extra = types.records.filter(t => data.feeTypeIds.includes(t.id)).reduce((a, t) => a + (t.defaultAmount ?? 0), 0);
    const students = await zite.students.findAll({ filters: { section: { in: sections.records.map(s => s.id) }, status: 'Active' }, limit: 2000 });
    const recs = students.records
      .filter(s => !billed.has(s.id))
      .map(s => ({
        student: s.id, feeMonth: monthStart, feeTypes: data.feeTypeIds,
        amount: (feeOf.get(secClass.get(one(s.section) ?? '') ?? '') ?? 0) + extra,
        discount: s.feeDiscount ?? 0, dueDate: `${data.month}-${String(data.dueDay).padStart(2, '0')}`, status: 'Unpaid',
      }));
    for (let i = 0; i < recs.length; i += 100) await zite.feeInvoices.bulkCreate({ records: recs.slice(i, i + 100) });
    return { created: recs.length, skipped: students.records.length - recs.length };
  });

export const recordPayment = signedInFn({ method: 'POST', description: 'Records a fee payment against an invoice' })
  .validator(z.object({ invoiceId: z.string(), amount: z.number().positive(), method: z.enum(['Cash', 'Bank', 'Mobile Money']), reference: z.string().default(''), date: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const { rows } = await zite.sql({ query: `${INVOICE_SQL} WHERE i.id = $1`, params: [data.invoiceId] });
    if (!rows[0]) throw new ZiteError('NOT_FOUND', 'Invoice not found');
    const inv = mapInvoice(rows[0]);
    if (data.amount > inv.balance + 0.001) throw new ZiteError('BAD_REQUEST', `Amount is more than the balance of ${inv.balance}.`);
    await zite.payments.create({ record: { invoice: data.invoiceId, amount: data.amount, method: data.method, reference: data.reference, paymentDate: data.date ?? todayIso() } });
    const status = inv.paid + data.amount >= inv.net - 0.001 ? 'Paid' : 'Partial';
    await zite.feeInvoices.update({ id: data.invoiceId, record: { status } });
    return { status };
  });

// From Project 2: change an invoice's discount or add a late fee; status follows the new balance.
export const updateInvoice = signedInFn({ method: 'POST', description: 'Changes the discount or late fee of a fee invoice' })
  .validator(z.object({ id: z.string(), discount: z.number().min(0), lateFee: z.number().min(0) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const { rows } = await zite.sql({ query: `${INVOICE_SQL} WHERE i.id = $1`, params: [data.id] });
    if (!rows[0]) throw new ZiteError('NOT_FOUND', 'Invoice not found');
    const inv = mapInvoice(rows[0]);
    if (inv.status === 'Deleted') throw new ZiteError('CONFLICT', 'Restore the invoice before changing it');
    if (data.discount > inv.amount) throw new ZiteError('BAD_REQUEST', 'Discount cannot be more than the invoice amount');
    const net = inv.amount - data.discount + data.lateFee;
    const status = inv.paid >= net - 0.001 ? 'Paid' : inv.paid > 0 ? 'Partial' : 'Unpaid';
    await zite.feeInvoices.update({ id: data.id, record: { discount: data.discount, lateFee: data.lateFee, status } });
    await audit(context.user, 'adjust invoice', 'Fee invoice', data.id, `discount ${data.discount}, late fee ${data.lateFee}`);
    return { status };
  });

export const setInvoiceDeleted = signedInFn({ method: 'POST', description: 'Deletes or restores a fee invoice' })
  .validator(z.object({ id: z.string(), deleted: z.boolean() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    let status = 'Deleted';
    if (!data.deleted) {
      const { rows } = await zite.sql({ query: `${INVOICE_SQL} WHERE i.id = $1`, params: [data.id] });
      const inv = rows[0] ? mapInvoice(rows[0]) : null;
      status = !inv || inv.paid === 0 ? 'Unpaid' : inv.paid >= inv.net ? 'Paid' : 'Partial';
    }
    await zite.feeInvoices.update({ id: data.id, record: { status } });
  });

export const adjustClassFees = signedInFn({ method: 'POST', description: 'Raises or lowers the monthly fee of chosen classes by a percentage or an amount' })
  .validator(z.object({ classIds: z.array(z.string()).min(1), direction: z.enum(['increase', 'decrease']), mode: z.enum(['percent', 'amount']), value: z.number().positive() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const { records } = await zite.classes.findAll({ limit: 200 });
    const sign = data.direction === 'increase' ? 1 : -1;
    await Promise.all(
      records.filter(c => data.classIds.includes(c.id)).map(c => {
        const fee = c.monthlyFee ?? 0;
        const change = data.mode === 'percent' ? (fee * data.value) / 100 : data.value;
        return zite.classes.update({ id: c.id, record: { monthlyFee: Math.max(0, Math.round(fee + sign * change)) } });
      }),
    );
  });

export const listFeeTypes = signedInFn({ method: 'GET', description: 'Fee types / heads' }).handler(async ({ context }) => {
  await requireRole(context.user, OFFICE);
  const { records } = await zite.feeTypes.findAll({ limit: 200 });
  return records.map(t => ({ id: t.id, name: t.feeName ?? '', amount: t.defaultAmount ?? 0 }));
});

export const saveFeeType = signedInFn({ method: 'POST', description: 'Creates or edits a fee type' })
  .validator(z.object({ id: z.string().optional(), name: z.string().min(2), amount: z.number().min(0) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const record = { feeName: data.name, defaultAmount: data.amount };
    if (data.id) await zite.feeTypes.update({ id: data.id, record });
    else await zite.feeTypes.create({ record });
  });

export const deleteFeeType = signedInFn({ method: 'POST', description: 'Deletes a fee type' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    await zite.feeTypes.delete({ id: data.id });
  });
