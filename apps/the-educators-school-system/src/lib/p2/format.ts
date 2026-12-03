// Helpers used by Project 2's print templates, kept as they were.
export const money = (v: number, currency = 'ETB') => `${currency} ${Math.round(v ?? 0).toLocaleString('en-US')}`;
export const fmtDate = (s?: string | null) => {
  if (!s) return '—';
  const d = new Date(`${s.slice(0, 10)}T12:00:00`);
  return isNaN(d.getTime()) ? s : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
