import { z } from 'zod';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { requireRole, audit, notify, OFFICE, ALL, LEADERS } from './access.server';
import { one, todayIso, type Role } from './util';

// ---------- Salaries ----------
export const generateSalaries = signedInFn({ method: 'POST', description: 'Creates salary slips for all active staff for one month, deducting loan installments' })
  .validator(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const monthStart = `${data.month}-01`;
    const [staff, loans, existing] = await Promise.all([
      zite.staff.findAll({ limit: 1000 }),
      zite.staffLoans.findAll({ filters: { status: 'Active' }, limit: 1000 }),
      zite.salaries.findAll({ filters: { salaryMonth: monthStart }, limit: 1000 }),
    ]);
    const done = new Set(existing.records.map(s => one(s.staffMember)));
    const recs = staff.records.filter(s => s.active !== false && (s.monthlySalary ?? 0) > 0 && !done.has(s.id)).map(s => {
      const loan = loans.records.filter(l => one(l.staffMember) === s.id)
        .reduce((a, l) => a + Math.min(l.monthlyInstallment ?? 0, Math.max((l.amount ?? 0) - (l.repaid ?? 0), 0)), 0);
      return { title: `${s.fullName ?? ''} — ${data.month}`, staffMember: s.id, salaryMonth: monthStart, basic: s.monthlySalary ?? 0, allowances: 0, deductions: 0, loanDeduction: loan, status: 'Unpaid' };
    });
    for (let i = 0; i < recs.length; i += 100) await zite.salaries.bulkCreate({ records: recs.slice(i, i + 100) });
    await audit(context.user, 'generate', 'Salaries', data.month, `${recs.length} slips`);
    return { created: recs.length, skipped: existing.records.length };
  });

export const paySalary = signedInFn({ method: 'POST', description: 'Marks a salary as paid and applies its loan deduction to the staff member\'s loans' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const s = await zite.salaries.findOne({ id: data.id });
    if (!s) throw new ZiteError('NOT_FOUND', 'Salary not found');
    if (s.status === 'Paid') return;
    await zite.salaries.update({ id: s.id, record: { status: 'Paid', paidOn: todayIso() } });
    let left = s.loanDeduction ?? 0;
    if (left > 0) {
      const { records } = await zite.staffLoans.findAll({ filters: { staffMember: one(s.staffMember) ?? '', status: 'Active' }, limit: 50 });
      for (const l of records) {
        if (left <= 0) break;
        const owed = Math.max((l.amount ?? 0) - (l.repaid ?? 0), 0);
        const pay = Math.min(owed, left);
        left -= pay;
        const repaid = (l.repaid ?? 0) + pay;
        await zite.staffLoans.update({ id: l.id, record: { repaid, status: repaid >= (l.amount ?? 0) ? 'Cleared' : 'Active' } });
      }
    }
    await audit(context.user, 'pay', 'Salaries', s.id);
  });

// ---------- Families & fees ----------
export const familySummary = signedInFn({ method: 'GET', description: 'Fee balance and wallet credit for every family' }).handler(async ({ context }) => {
  await requireRole(context.user, OFFICE);
  const { rows } = await zite.sql({
    query: `WITH inv AS (
        SELECT s."familyCode" AS fam, s.id AS sid, i."amount" - COALESCE(i."discount",0) + COALESCE(i."lateFee",0) AS net,
          COALESCE((SELECT SUM(p."amount") FROM "FeeInvoicesPayments" l JOIN "Payments" p ON p.id=l."paymentsId" WHERE l."feeInvoicesId"=i.id),0) AS paid
        FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id JOIN "Students" s ON s.id=ls."studentsId"
        WHERE i."status" <> 'Deleted' AND COALESCE(s."familyCode",'') <> ''),
      fam AS (SELECT "familyCode" AS fam, COUNT(*) AS kids, string_agg("fullName", ', ') AS names, MAX("guardianName") AS guardian, MAX("guardianPhone") AS phone
        FROM "Students" WHERE "status"='Active' AND COALESCE("familyCode",'') <> '' GROUP BY 1),
      w AS (SELECT "familyCode" AS fam, SUM(CASE WHEN "type"='Credit' THEN "amount" ELSE -"amount" END) AS credit FROM "WalletTransactions" GROUP BY 1)
      SELECT f.fam, f.kids, f.names, f.guardian, f.phone, COALESCE(SUM(inv.net),0) AS net, COALESCE(SUM(inv.paid),0) AS paid, COALESCE(MAX(w.credit),0) AS credit
      FROM fam f LEFT JOIN inv ON inv.fam=f.fam LEFT JOIN w ON w.fam=f.fam GROUP BY f.fam, f.kids, f.names, f.guardian, f.phone ORDER BY f.fam`,
  });
  return rows.map(r => {
    const net = Number(r.net), paid = Number(r.paid);
    return { family: String(r.fam), kids: Number(r.kids), names: String(r.names ?? ''), guardian: String(r.guardian ?? ''), phone: String(r.phone ?? ''), net, paid, balance: Math.max(net - paid, 0), credit: Number(r.credit) };
  });
});

const balanceOf = async (invoiceId: string) => {
  const { rows } = await zite.sql({
    query: `SELECT i."amount" - COALESCE(i."discount",0) + COALESCE(i."lateFee",0) AS net, COALESCE((SELECT SUM(p."amount") FROM "FeeInvoicesPayments" l JOIN "Payments" p ON p.id=l."paymentsId" WHERE l."feeInvoicesId"=i.id),0) AS paid, i."status" FROM "FeeInvoices" i WHERE i.id=$1`,
    params: [invoiceId],
  });
  return rows[0] ? Math.max(Number(rows[0].net) - Number(rows[0].paid), 0) : 0;
};

export const bulkPay = signedInFn({ method: 'POST', description: 'Pays the full balance of several invoices at once' })
  .validator(z.object({ invoiceIds: z.array(z.string()).min(1).max(100), method: z.enum(['Cash', 'Bank', 'Mobile Money']), reference: z.string().default('') }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    let total = 0;
    const payments: { invoice: string; amount: number; method: string; reference: string; paymentDate: string }[] = [];
    for (const id of data.invoiceIds) {
      const bal = await balanceOf(id);
      if (bal > 0) { payments.push({ invoice: id, amount: bal, method: data.method, reference: data.reference, paymentDate: todayIso() }); total += bal; }
    }
    if (payments.length) {
      await zite.payments.bulkCreate({ records: payments });
      await Promise.all(payments.map(p => zite.feeInvoices.update({ id: p.invoice, record: { status: 'Paid' } })));
    }
    await audit(context.user, 'bulk pay', 'Fee Invoices', '', `${payments.length} invoices, ${total}`);
    return { paid: payments.length, total };
  });

export const payFromWallet = signedInFn({ method: 'POST', description: "Uses a family's wallet credit to pay its unpaid invoices, oldest first" })
  .validator(z.object({ family: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const fam = (await familySummaryRaw(data.family));
    let credit = fam.credit;
    let used = 0;
    for (const inv of fam.invoices) {
      if (credit <= 0) break;
      const pay = Math.min(credit, inv.balance);
      await zite.payments.create({ record: { invoice: inv.id, amount: pay, method: 'Cash', reference: 'Wallet', paymentDate: todayIso() } });
      await zite.feeInvoices.update({ id: inv.id, record: { status: pay >= inv.balance ? 'Paid' : 'Partial' } });
      credit -= pay; used += pay;
    }
    if (used > 0) await zite.walletTransactions.create({ record: { description: 'Fees paid from wallet', familyCode: data.family, type: 'Debit', amount: used, transactionDate: todayIso() } });
    return { used };
  });

async function familySummaryRaw(family: string) {
  const [inv, w] = await Promise.all([
    zite.sql({
      query: `SELECT i.id, i."amount" - COALESCE(i."discount",0) + COALESCE(i."lateFee",0) - COALESCE((SELECT SUM(p."amount") FROM "FeeInvoicesPayments" l JOIN "Payments" p ON p.id=l."paymentsId" WHERE l."feeInvoicesId"=i.id),0) AS bal
        FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id JOIN "Students" s ON s.id=ls."studentsId"
        WHERE s."familyCode"=$1 AND i."status" IN ('Unpaid','Partial') ORDER BY i."feeMonth"`, params: [family],
    }),
    zite.sql({ query: `SELECT COALESCE(SUM(CASE WHEN "type"='Credit' THEN "amount" ELSE -"amount" END),0) AS c FROM "WalletTransactions" WHERE "familyCode"=$1`, params: [family] }),
  ]);
  return { credit: Number(w.rows[0]?.c ?? 0), invoices: inv.rows.map(r => ({ id: String(r.id), balance: Number(r.bal) })).filter(i => i.balance > 0) };
}

export const createCustomFee = signedInFn({ method: 'POST', description: 'Creates a one-off fee invoice for a student' })
  .validator(z.object({ studentId: z.string(), amount: z.number().positive(), month: z.string().regex(/^\d{4}-\d{2}$/), feeTypeIds: z.array(z.string()).default([]), dueDate: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const r = await zite.feeInvoices.create({ record: { student: data.studentId, amount: data.amount, discount: 0, feeMonth: `${data.month}-01`, feeTypes: data.feeTypeIds, dueDate: data.dueDate ?? null, status: 'Unpaid' } });
    await audit(context.user, 'create', 'Custom Fee', r.id, String(data.amount));
    return { id: r.id };
  });

export const generateTransportFees = signedInFn({ method: 'POST', description: 'Bills each student on a transport route for one month' })
  .validator(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const monthStart = `${data.month}-01`;
    const types = await zite.feeTypes.findAll({ limit: 100 });
    const transport = types.records.find(t => (t.feeName ?? '').toLowerCase() === 'transport') ?? await zite.feeTypes.create({ record: { feeName: 'Transport', defaultAmount: 0 } });
    const [students, routes, billed] = await Promise.all([
      zite.students.findAll({ filters: { status: 'Active' }, limit: 2000 }),
      zite.transportRoutes.findAll({ limit: 200 }),
      zite.sql({
        query: `SELECT ls."studentsId" AS sid FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id JOIN "FeeInvoicesFeeTypes" lf ON lf."feeInvoicesId"=i.id
          WHERE lf."feeTypesId"=$1 AND i."status" <> 'Deleted' AND i."feeMonth" >= $2::date AND i."feeMonth" < ($2::date + interval '1 month')`,
        params: [transport.id, monthStart],
      }),
    ]);
    const done = new Set(billed.rows.map(r => String(r.sid)));
    const fee = new Map(routes.records.map(r => [r.id, r.monthlyFee ?? 0]));
    const recs = students.records.filter(s => one(s.transportRoute) && !done.has(s.id) && (fee.get(one(s.transportRoute)!) ?? 0) > 0)
      .map(s => ({ student: s.id, amount: fee.get(one(s.transportRoute)!) ?? 0, discount: 0, feeMonth: monthStart, feeTypes: [transport.id], status: 'Unpaid' }));
    for (let i = 0; i < recs.length; i += 100) await zite.feeInvoices.bulkCreate({ records: recs.slice(i, i + 100) });
    return { created: recs.length };
  });

export const assignStudentExtras = signedInFn({ method: 'POST', description: 'Sets a student\'s transport route and campus' })
  .validator(z.object({ studentId: z.string(), routeId: z.string().nullable(), campusId: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    await zite.students.update({ id: data.studentId, record: { transportRoute: data.routeId ? [data.routeId] : [], campus: data.campusId ? [data.campusId] : [] } });
  });

export const transportReport = signedInFn({ method: 'GET', description: 'Students on each transport route' }).handler(async ({ context }) => {
  await requireRole(context.user, OFFICE);
  const { rows } = await zite.sql({
    query: `SELECT s.id, s."fullName", s."admissionNumber", s."guardianPhone", r.id AS rid, c.id AS cid
      FROM "Students" s LEFT JOIN "StudentsTransportRoutes" lr ON lr."studentsId"=s.id LEFT JOIN "TransportRoutes" r ON r.id=lr."transportRoutesId"
      LEFT JOIN "CampusesStudents" lc ON lc."studentsId"=s.id LEFT JOIN "Campuses" c ON c.id=lc."campusesId"
      WHERE s."status"='Active' ORDER BY s."fullName" LIMIT 3000`,
  });
  return rows.map(r => ({ id: String(r.id), name: String(r.fullName ?? ''), admissionNumber: Number(r.admissionNumber ?? 0), phone: String(r.guardianPhone ?? ''), routeId: r.rid ? String(r.rid) : null, campusId: r.cid ? String(r.cid) : null }));
});

// ---------- Point of sale ----------
export const recordSale = signedInFn({ method: 'POST', description: 'Sells products at the school shop and reduces stock' })
  .validator(z.object({ items: z.array(z.object({ productId: z.string(), qty: z.number().int().positive() })).min(1), customer: z.string().default(''), method: z.enum(['Cash', 'Mobile Money', 'Bank']) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, OFFICE);
    const { records } = await zite.products.findAll({ filters: { id: { in: data.items.map(i => i.productId) } }, limit: 100 });
    const lines = data.items.map(i => {
      const p = records.find(r => r.id === i.productId);
      if (!p) throw new ZiteError('NOT_FOUND', 'A product no longer exists.');
      if ((p.stock ?? 0) < i.qty) throw new ZiteError('BAD_REQUEST', `Only ${p.stock ?? 0} of ${p.productName} left.`);
      return { p, qty: i.qty, total: (p.price ?? 0) * i.qty };
    });
    await Promise.all(lines.map(l => zite.products.update({ id: l.p.id, record: { stock: (l.p.stock ?? 0) - l.qty } })));
    const total = lines.reduce((a, l) => a + l.total, 0);
    const receipt = `R-${Date.now().toString().slice(-8)}`;
    await zite.sales.create({ record: { receipt, customer: data.customer, items: lines.map(l => `${l.qty} × ${l.p.productName} @ ${l.p.price ?? 0}`).join('\n'), total, method: data.method, saleDate: todayIso() } });
    return { receipt, total };
  });

// ---------- Messaging ----------
const AUDIENCES = ['All parents', 'Parents of a class', 'Fee defaulters', 'All staff', 'Specific numbers', 'Inquiries'] as const;

export const sendMessage = signedInFn({ method: 'POST', description: 'Queues an SMS, WhatsApp, Telegram, email or in-app message to parents, staff or numbers' })
  .validator(z.object({
    channel: z.enum(['SMS', 'WhatsApp', 'Telegram', 'Email', 'App']), audience: z.enum(AUDIENCES), classId: z.string().optional(),
    numbers: z.string().default(''), subject: z.string().min(1), body: z.string().min(1),
  }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, [...LEADERS, 'Accountant', 'Registrar', 'Teacher']);
    const email = data.channel === 'Email';
    const col = (s: string, p: string, e: string) => (email ? e : p) || s;
    let recipients: string[] = [];
    if (data.audience === 'Specific numbers') recipients = data.numbers.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
    else if (data.audience === 'All staff') {
      const { records } = await zite.staff.findAll({ limit: 1000 });
      recipients = records.filter(s => s.active !== false).map(s => col('', s.phone ?? '', s.email ?? ''));
    } else if (data.audience === 'Inquiries') {
      const { records } = await zite.admissionInquiries.findAll({ limit: 2000 });
      recipients = records.filter(r => r.status !== 'Closed' && r.status !== 'Converted').map(r => r.phone ?? '');
    } else {
      const where = data.audience === 'Parents of a class'
        ? `AND s.id IN (SELECT ss."studentsId" FROM "SectionsStudents" ss JOIN "ClassesSections" cs ON cs."sectionsId"=ss."sectionsId" WHERE cs."classesId"=$1)`
        : data.audience === 'Fee defaulters'
          ? `AND s.id IN (SELECT ls."studentsId" FROM "FeeInvoices" i JOIN "FeeInvoicesStudents" ls ON ls."feeInvoicesId"=i.id WHERE i."status" IN ('Unpaid','Partial'))` : '';
      const { rows } = await zite.sql({ query: `SELECT DISTINCT s."guardianPhone" AS p FROM "Students" s WHERE s."status"='Active' ${where}`, params: data.audience === 'Parents of a class' ? [data.classId ?? ''] : [] });
      recipients = rows.map(r => String(r.p ?? ''));
    }
    recipients = [...new Set(recipients.filter(Boolean))];
    if (data.channel === 'App') {
      const roles: Role[] = ['Super Admin', 'Accountant', 'Teacher', 'School Director', 'Registrar', 'Health Officer', 'Report Officer', 'EMIS Officer'];
      await notify({ title: data.subject, message: data.body, category: 'Announcement', roles });
    } else if (!recipients.length) throw new ZiteError('BAD_REQUEST', 'No recipients found for that audience.');
    await zite.outboxMessages.create({
      record: { subject: data.subject, channel: data.channel, audience: data.audience, recipients: recipients.join('\n'), recipientCount: data.channel === 'App' ? 0 : recipients.length, body: data.body, status: data.channel === 'App' ? 'Sent' : 'Queued' },
    });
    await audit(context.user, 'send', 'Messages', data.channel, `${recipients.length} recipients`);
    return { count: recipients.length, queued: data.channel !== 'App' };
  });

export const listOutbox = signedInFn({ method: 'GET', description: 'History of sent and queued messages' }).handler(async ({ context }) => {
  await requireRole(context.user, ALL);
  const { records } = await zite.outboxMessages.findAll({ limit: 500, sort: [{ field: 'sentAt', direction: 'desc' }] });
  return records.map(r => ({ id: r.id, subject: r.subject ?? '', channel: r.channel ?? '', audience: r.audience ?? '', count: r.recipientCount ?? 0, body: r.body ?? '', status: r.status ?? 'Queued', sentAt: r.sentAt ?? '' }));
});

// ---------- ID cards & certificates ----------
export const getCardPeople = signedInFn({ method: 'GET', description: 'Students of a section, or all staff, for ID cards and certificates' })
  .validator(z.object({ kind: z.enum(['Student', 'Staff']), sectionId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, [...LEADERS, 'Registrar', 'Accountant']);
    if (data.kind === 'Staff') {
      const { records } = await zite.staff.findAll({ limit: 1000 });
      return records.filter(s => s.active !== false).map(s => ({ id: s.id, name: s.fullName ?? '', code: s.staffId ?? '', sub: s.role ?? '', phone: s.phone ?? '', photo: s.photo?.[0]?.url ?? null, extra: '', guardian: '', gender: s.gender ?? '', dob: '', enrolled: s.employmentDate ?? '', specialization: s.specialization ?? '' }));
    }
    const { rows } = await zite.sql({
      query: `SELECT s.id, s."fullName", s."admissionNumber", s."guardianPhone", s."dateOfBirth", c."className" || ' — ' || sec."sectionName" AS cls
        FROM "Students" s JOIN "SectionsStudents" ss ON ss."studentsId"=s.id JOIN "Sections" sec ON sec.id=ss."sectionsId"
        LEFT JOIN "ClassesSections" cs ON cs."sectionsId"=sec.id LEFT JOIN "Classes" c ON c.id=cs."classesId"
        WHERE s."status"='Active' ${data.sectionId ? 'AND sec.id=$1' : ''} ORDER BY s."fullName" LIMIT 500`,
      params: data.sectionId ? [data.sectionId] : [],
    });
    const photos = await zite.students.findAll({ filters: { id: { in: rows.map(r => String(r.id)) } }, limit: 500 });
    const ph = new Map(photos.records.map(p => [p.id, p.photo?.[0]?.url ?? null]));
    const info = new Map(photos.records.map(p => [p.id, p]));
    return rows.map(r => ({ id: String(r.id), name: String(r.fullName ?? ''), code: String(r.admissionNumber ?? ''), sub: String(r.cls ?? ''), phone: String(r.guardianPhone ?? ''), photo: ph.get(String(r.id)) ?? null, extra: r.dateOfBirth ? String(r.dateOfBirth) : '',
      guardian: info.get(String(r.id))?.guardianName ?? '', gender: info.get(String(r.id))?.gender ?? '', dob: r.dateOfBirth ? String(r.dateOfBirth).slice(0, 10) : '',
      enrolled: info.get(String(r.id))?.admissionDate ?? '', specialization: '' }));
  });
