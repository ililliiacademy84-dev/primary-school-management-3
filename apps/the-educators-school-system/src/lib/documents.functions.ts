import { z } from 'zod';
import { publicFn, signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { audit, requireRole, LEADERS } from './access.server';

const ISSUERS = [...LEADERS, 'Registrar' as const];
const PREFIX: Record<string, string> = { leaving: 'SL', character: 'CC', dob: 'DB', designer: 'DC', classic: 'GC' };

const code = () => {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return [...b].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 10).toUpperCase();
};

/** Issues numbered, verifiable certificates and records them in the issuance history. */
export const issueCertificates = signedInFn({ method: 'POST', description: 'Issues numbered certificates with QR verification codes' })
  .validator(z.object({
    kind: z.enum(['leaving', 'character', 'dob', 'designer', 'classic']),
    title: z.string().min(1).max(200),
    design: z.string().max(60),
    recipients: z.array(z.object({ name: z.string().min(1).max(200), studentId: z.string().optional() })).min(1).max(300),
  }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ISSUERS);
    const year = new Date().getFullYear();
    const prefix = `${PREFIX[data.kind]}-${year}-`;
    const { rows } = await zite.sql({
      query: `SELECT COALESCE(MAX(CAST(SUBSTRING("certificateNumber" FROM ${prefix.length + 1}) AS INTEGER)),0) AS n FROM "IssuedCertificates" WHERE "certificateNumber" LIKE $1`,
      params: [`${prefix}%`],
    });
    let n = Number(rows[0]?.n ?? 0);
    const today = new Date().toISOString().slice(0, 10);
    const out: { name: string; certNo: string; code: string }[] = [];
    for (let i = 0; i < data.recipients.length; i += 100) {
      const batch = data.recipients.slice(i, i + 100).map(r => ({ ...r, certNo: `${prefix}${String(++n).padStart(4, '0')}`, code: code() }));
      await zite.issuedCertificates.bulkCreate({
        records: batch.map(r => ({
          certificateTitle: data.title, recipientName: r.name, student: r.studentId ? [r.studentId] : undefined, issuedOn: today,
          certificateNumber: r.certNo, verificationCode: r.code, certificateKind: data.kind, designUsed: data.design, certificateStatus: 'Valid', issuedBy: context.user.email,
        })),
      });
      out.push(...batch.map(r => ({ name: r.name, certNo: r.certNo, code: r.code })));
    }
    await audit(context.user, `Issued ${data.kind} certificate`, 'Issued Certificates', out.map(o => o.certNo).join(', ').slice(0, 200), data.title);
    return out;
  });

export const listIssuedCertificates = signedInFn({ method: 'GET', description: 'Certificate issuance history' })
  .handler(async ({ context }) => {
    await requireRole(context.user, ISSUERS);
    const { records } = await zite.issuedCertificates.findAll({ limit: 2000, sort: [{ field: 'issuedOn', direction: 'desc' }] });
    return records.filter(r => r.certificateNumber).map(r => ({
      id: r.id, number: r.certificateNumber ?? '', code: r.verificationCode ?? '', title: r.certificateTitle ?? '', name: r.recipientName ?? '',
      kind: r.certificateKind ?? '', design: r.designUsed ?? '', issuedOn: r.issuedOn ?? '', status: r.certificateStatus ?? 'Valid', issuedBy: r.issuedBy ?? '',
    }));
  });

export const setCertificateStatus = signedInFn({ method: 'POST', description: 'Revokes or restores an issued certificate' })
  .validator(z.object({ id: z.string(), status: z.enum(['Valid', 'Revoked']) }))
  .handler(async ({ data, context }) => {
    await requireRole(context.user, ISSUERS);
    const r = await zite.issuedCertificates.findOne({ id: data.id });
    if (!r) throw new ZiteError('NOT_FOUND', 'No such certificate');
    await zite.issuedCertificates.update({ id: r.id, record: { certificateStatus: data.status } });
    await audit(context.user, `Certificate ${data.status}`, 'Issued Certificates', r.certificateNumber ?? r.id);
  });

/** Public check for a certificate's QR code. Returns only what's printed on the certificate. */
export const verifyCertificate = publicFn({ method: 'GET', description: 'Checks whether a certificate verification code is genuine' })
  .validator(z.object({ code: z.string().min(4).max(20) }))
  .handler(async ({ data }) => {
    const { records } = await zite.issuedCertificates.findAll({ filters: { verificationCode: data.code.toUpperCase() }, limit: 1 });
    const r = records[0];
    if (!r || r.verificationCode !== data.code.toUpperCase()) return null;
    const settings = await zite.schoolSettings.findAll({ filters: { settingKey: 'schoolName' }, limit: 1 });
    return {
      number: r.certificateNumber ?? '', title: r.certificateTitle ?? '', name: r.recipientName ?? '', issuedOn: r.issuedOn ?? '',
      status: r.certificateStatus ?? 'Valid', school: settings.records[0]?.value || 'The Educators',
    };
  });
