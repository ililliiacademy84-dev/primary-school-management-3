export const one = (v: string | string[] | null | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v ?? undefined;

export const money = (n: number | null | undefined) =>
  `KES ${Math.round(Number(n ?? 0)).toLocaleString('en-US')}`;

export const num = (n: number | null | undefined) => Math.round(Number(n ?? 0)).toLocaleString('en-US');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (iso?: string | null) => {
  if (!iso) return '—';
  const [y, m] = iso.slice(0, 7).split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
};
export const dateLabel = (iso?: string | null) => {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
};

/** Today's date in Nairobi as YYYY-MM-DD. */
export const todayIso = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());

export const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s?: string | null) => {
  if (!s) return undefined;
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export type GradeRow = { id: string; grade: string; minPercent: number; remark: string };
export const gradeFor = (pct: number, scale: GradeRow[]) => {
  const sorted = [...scale].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.find(g => pct >= g.minPercent) ?? sorted[sorted.length - 1];
};

export type Role = 'Super Admin' | 'Accountant' | 'Teacher' | 'Homeroom Teacher' | 'School Director' | 'Registrar' | 'Health Officer' | 'Report Officer' | 'EMIS Officer';
export const ROLES: Role[] = ['Super Admin', 'School Director', 'Registrar', 'Accountant', 'Teacher', 'Homeroom Teacher', 'Health Officer', 'Report Officer', 'EMIS Officer'];
export const LEVELS = ['PPS', 'Daycare', 'KG', 'Grades 1-4', 'Grades 5-8'] as const;

export const REPORT_TYPES = ['registration', 'enrollment', 'teachers', 'gender', 'grade', 'attendance', 'health', 'playground', 'academicYear', 'emis'] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

/** Homeroom teachers can do everything a teacher can. */
export const roleAllowed = (role: string | null | undefined, roles: readonly string[]) =>
  !!role && (roles.includes(role) || (role === 'Homeroom Teacher' && roles.includes('Teacher')));
export const ROLE_LABEL: Record<string, string> = { Registrar: 'Record Officer / Registrar', 'Super Admin': 'Super Administrator' };
