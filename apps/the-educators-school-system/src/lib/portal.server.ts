import { zite } from 'zitejs/db';
import { ZiteError } from 'zitejs/start';
import { assertNotBlocked, requireStudent } from './access.server';
import { one } from './util';

type U = { id: string; email: string; name?: string | null };

/** The signed-in student plus the section, class and group they belong to. */
export async function studentCtx(user: U, childId?: string) {
  const student = childId ? await requireChild(user, childId) : await requireStudent(user);
  const sectionId = one(student.section) ?? null;
  const section = sectionId ? await zite.sections.findOne({ id: sectionId }) : null;
  return {
    student,
    sectionId,
    sectionName: section?.sectionName ?? '',
    classId: one(section?.class) ?? null,
    groupId: one(student.studentGroup) ?? null,
  };
}

export const WINDOW_MS = 15_000;

/** The short code a QR attendance session shows during one 15-second window. */
export async function codeFor(secret: string, window: number) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}:${window}`));
  return [...new Uint8Array(buf)].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');
}

export type Question = { q: string; answer: string; options: string[] };

/** Parses "question | correct | wrong | wrong" lines. Options are shuffled per question deterministically. */
export function parseQuestions(text: string | null | undefined): Question[] {
  return String(text ?? '').split('\n').map(l => l.trim()).filter(Boolean).map((line, i) => {
    const [q, answer = '', ...wrong] = line.split('|').map(x => x.trim());
    const opts = wrong.length ? [answer, ...wrong.filter(Boolean)] : [];
    const rot = opts.length ? (i * 7 + q.length) % opts.length : 0;
    return { q, answer, options: [...opts.slice(rot), ...opts.slice(0, rot)] };
  });
}

export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Children whose guardian email is the signed-in parent's. */
export async function childrenOf(user: U) {
  await assertNotBlocked(user);
  const email = user.email.toLowerCase();
  const { records } = await zite.students.findAll({ filters: { guardianEmail: email }, limit: 20 });
  return records.filter(s => (s.guardianEmail ?? '').toLowerCase() === email && s.status !== 'Archived');
}

export async function requireChild(user: U, childId: string) {
  const kids = await childrenOf(user);
  const child = kids.find(k => k.id === childId);
  if (!child) throw new ZiteError('NOT_FOUND', 'No such child on your account.');
  return child;
}
