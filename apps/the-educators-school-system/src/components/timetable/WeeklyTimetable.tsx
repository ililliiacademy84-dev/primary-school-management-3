import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Printer } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { lookupsQuery, moduleQuery } from '../ModuleManager';
import { openPrint } from '../../lib/p2/print';
import { esc } from '../../lib/p2/format';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
type E = { id: string; day: string; start: string; end: string; subject: string; classId: string; teacherId: string; room: string };
const s = (v: unknown) => (Array.isArray(v) ? String(v[0] ?? '') : String(v ?? ''));

/** Finds teacher and room double-bookings in the class timetable. */
function conflicts(all: E[]) {
  const bad = new Map<string, string>();
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    if (a.day !== b.day || !a.start || !b.start || !(a.start < b.end && b.start < a.end)) continue;
    if (a.teacherId && a.teacherId === b.teacherId) { bad.set(a.id, 'Teacher double-booked'); bad.set(b.id, 'Teacher double-booked'); }
    if (a.room && a.room.toLowerCase() === b.room.toLowerCase()) { bad.set(a.id, bad.get(a.id) ?? 'Room double-booked'); bad.set(b.id, bad.get(b.id) ?? 'Room double-booked'); }
  }
  return bad;
}

export function WeeklyTimetable() {
  const { data: rows = [] } = useQuery(moduleQuery('timetable'));
  const { data: lk } = useQuery(lookupsQuery);
  const [by, setBy] = useState<'class' | 'teacher'>('class');
  const [layout, setLayout] = useState<'columns' | 'grid'>('columns');
  const [pick, setPick] = useState<string>();
  const all: E[] = useMemo(() => rows.filter(r => (r.kind ?? 'Class') === 'Class').map(r => ({
    id: String(r.id), day: s(r.day), start: s(r.startTime), end: s(r.endTime), subject: s(r.subject), classId: s(r.class), teacherId: s(r.teacher), room: s(r.room),
  })), [rows]);
  const bad = useMemo(() => conflicts(all), [all]);
  const options = (by === 'class' ? lk?.classes : lk?.staff) ?? [];
  const sel = pick ?? options[0]?.id;
  const name = (list: { id: string; label: string }[] | undefined, id: string) => list?.find(x => x.id === id)?.label ?? '';
  const mine = all.filter(e => (by === 'class' ? e.classId : e.teacherId) === sel).sort((a, b) => a.start.localeCompare(b.start));
  const slots = [...new Set(mine.map(e => `${e.start}–${e.end}`))].sort();
  const other = (e: E) => (by === 'class' ? name(lk?.staff, e.teacherId) : name(lk?.classes, e.classId));
  const title = `${by === 'class' ? 'Class' : 'Teacher'} timetable: ${name(options, sel ?? '')}`;
  const print = () => {
    const body = layout === 'columns'
      ? `<table border="1" cellpadding="6">${DAYS.map(d => `<tr><th>${d}</th><td>${mine.filter(e => e.day === d).map(e => `<div><b>${e.start}–${e.end}</b> ${esc(e.subject)} <small>${esc(other(e))}${e.room ? ` · ${esc(e.room)}` : ''}</small></div>`).join('')}</td></tr>`).join('')}</table>`
      : `<table border="1" cellpadding="6"><tr><th>Time</th>${DAYS.map(d => `<th>${d}</th>`).join('')}</tr>${slots.map(t => `<tr><th>${t}</th>${DAYS.map(d => `<td>${mine.filter(e => e.day === d && `${e.start}–${e.end}` === t).map(e => `${esc(e.subject)}<br><small>${esc(other(e))}</small>`).join('')}</td>`).join('')}</tr>`).join('')}</table>`;
    openPrint(title, `<h2>${esc(title)}</h2>${body}`, 'th{text-align:left;background:#f3f3f3}td div{margin:2px 0}');
  };
  const Card = ({ e }: { e: E }) => (
    <div className={cn('rounded-md border-s-4 bg-card px-2 py-1.5 shadow-sm', bad.has(e.id) ? 'border-destructive' : 'border-primary')} title={bad.get(e.id)}>
      <div className="text-xs tabular-nums text-muted-foreground">{e.start}–{e.end}{e.room && ` · ${e.room}`}</div>
      <div className="text-sm font-medium">{e.subject}</div>
      <div className="text-xs text-muted-foreground">{other(e)}</div>
      {bad.has(e.id) && <div className="text-xs text-destructive">{bad.get(e.id)}</div>}
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Sel value={by} onChange={v => { setBy(v as typeof by); setPick(undefined); }} items={[['class', 'Class-wise'], ['teacher', 'Teacher-wise']]} />
        <Sel value={sel} onChange={setPick} items={options.map(o => [o.id, o.label])} placeholder="Choose" />
        <Sel value={layout} onChange={v => setLayout(v as typeof layout)} items={[['columns', 'Layout: day columns (Project 2)'], ['grid', 'Layout: period grid']]} />
        <Button size="sm" variant="outline" className="ms-auto" disabled={!mine.length} onClick={print}><Printer className="me-1 h-4 w-4" />Print / PDF</Button>
      </div>
      {bad.size > 0 && <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2 text-sm text-destructive"><AlertTriangle className="h-4 w-4" />{bad.size} period(s) clash with another class's teacher or room. Edit them in the list tab.</div>}
      {layout === 'columns' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {DAYS.map(d => <div key={d} className="min-h-40 rounded-xl border bg-muted/40 p-2.5"><div className="mb-2 text-sm font-semibold">{d}</div><div className="space-y-1.5">{mine.filter(e => e.day === d).map(e => <Card key={e.id} e={e} />)}</div></div>)}
        </div>
      ) : (
        <div className="overflow-x-auto"><table className="w-full border text-sm">
          <thead><tr className="bg-muted"><th className="p-2 text-left">Time</th>{DAYS.map(d => <th key={d} className="p-2 text-left">{d}</th>)}</tr></thead>
          <tbody>{slots.map(t => <tr key={t} className="border-t"><td className="p-2 font-mono text-xs">{t}</td>{DAYS.map(d => <td key={d} className="p-1 align-top">{mine.filter(e => e.day === d && `${e.start}–${e.end}` === t).map(e => <Card key={e.id} e={e} />)}</td>)}</tr>)}</tbody>
        </table>{!slots.length && <p className="py-6 text-center text-sm text-muted-foreground">No periods yet.</p>}</div>
      )}
    </div>
  );
}

function Sel({ value, onChange, items, placeholder }: { value?: string; onChange: (v: string) => void; items: string[][]; placeholder?: string }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger className="w-56"><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{items.map(([id, l]) => <SelectItem key={id} value={id}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );
}
