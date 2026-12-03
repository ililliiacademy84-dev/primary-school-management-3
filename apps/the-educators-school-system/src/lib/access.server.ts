import { zite } from 'zitejs/db';
import { ZiteError } from 'zitejs/start';
import { roleAllowed, type Role } from './util';

type U = { id: string; email: string; name?: string | null };

/** Finds the signed-in person's staff record. The very first person to sign in, while no Super Admin exists, becomes one. */
export async function getStaffFor(user: U) {
  const email = user.email.toLowerCase();
  const { records } = await zite.staff.findAll({ limit: 1000 });
  const mine = records.find(s => (s.email ?? '').toLowerCase() === email && s.active !== false);
  if (mine) return mine;
  if (!records.some(s => s.role === 'Super Admin')) {
    return zite.staff.create({
      record: { fullName: user.name || email.split('@')[0], email, role: 'Super Admin', active: true },
    });
  }
  return null;
}

export async function requireRole(user: U, roles: Role[]) {
  await assertNotBlocked(user);
  const staff = await getStaffFor(user);
  if (!staff) throw new ZiteError('FORBIDDEN', 'Your email is not registered as school staff.');
  if (!roleAllowed(staff.role, roles)) throw new ZiteError('FORBIDDEN', 'You do not have access to this area.');
  return staff;
}

/** Records who did what. Never blocks the action it describes. */
export async function audit(user: U, action: string, entity: string, entityId: string, details = '') {
  try {
    await zite.auditLogs.create({ record: { action, entity, entityId, details, actorEmail: user.email } });
  } catch (e) {
    console.error('audit failed', e);
  }
}

/** Posts an in-app notification to everyone holding one of the roles. */
export async function notify(n: { title: string; message: string; category: string; roles: Role[]; link?: string }) {
  try {
    await zite.notifications.create({ record: { title: n.title, message: n.message, category: n.category, roles: n.roles, link: n.link ?? '' } });
  } catch (e) {
    console.error('notify failed', e);
  }
}

export const ADMIN: Role[] = ['Super Admin'];
export const OFFICE: Role[] = ['Super Admin', 'Accountant'];
export const REGISTRY: Role[] = ['Super Admin', 'Accountant', 'Registrar', 'School Director'];
export const LEADERS: Role[] = ['Super Admin', 'School Director'];
export const ACADEMIC: Role[] = ['Super Admin', 'School Director', 'Teacher'];
export const ATTEND: Role[] = ['Super Admin', 'School Director', 'Registrar', 'Teacher'];
export const HEALTH: Role[] = ['Super Admin', 'Health Officer'];
export const PLAY: Role[] = ['Super Admin', 'School Director', 'Teacher', 'Health Officer'];
export const REPORTS: Role[] = ['Super Admin', 'School Director', 'Registrar', 'Report Officer', 'EMIS Officer', 'Homeroom Teacher'];
export const EMIS: Role[] = ['Super Admin', 'School Director', 'EMIS Officer'];
export const ALL: Role[] = ['Super Admin', 'Accountant', 'Teacher', 'School Director', 'Registrar', 'Health Officer', 'Report Officer', 'EMIS Officer'];

/** The signed-in student's record, matched on their portal email. */
export async function getStudentFor(user: U) {
  const email = user.email.toLowerCase();
  const { records } = await zite.students.findAll({ filters: { studentEmail: email }, limit: 5 });
  return records.find(s => (s.studentEmail ?? '').toLowerCase() === email && s.status !== 'Transferred' && s.status !== 'Archived') ?? null;
}

export async function requireStudent(user: U) {
  await assertNotBlocked(user);
  const s = await getStudentFor(user);
  if (!s) throw new ZiteError('FORBIDDEN', 'Your email is not registered as a student.');
  return s;
}

/** The Control Center status for an email, or null when the account is usable. Expired suspensions lift themselves. */
export async function accountBlock(email: string) {
  const e = email.toLowerCase();
  const { records } = await zite.accountControls.findAll({ filters: { email: e }, limit: 5 });
  const row = records.find(r => (r.email ?? '').toLowerCase() === e);
  if (!row || !row.status || row.status === 'Active') return null;
  if (row.status === 'Suspended' && row.suspendedUntil && new Date(row.suspendedUntil) < new Date(new Date().toISOString().slice(0, 10))) {
    await zite.accountControls.update({ id: row.id, record: { status: 'Active', changedBy: 'Suspension expired' } });
    return null;
  }
  return { status: row.status, reason: row.reason ?? '', until: row.suspendedUntil ?? null };
}

export async function assertNotBlocked(user: U) {
  const b = await accountBlock(user.email);
  if (b) throw new ZiteError('FORBIDDEN', `Your account is ${b.status.toLowerCase()}${b.until ? ` until ${b.until}` : ''}. Contact the school office.`);
}
