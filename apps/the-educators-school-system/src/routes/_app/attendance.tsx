import { useEffect, useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { CalendarCheck, Loader2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { DatePicker } from '@project/components/ui/date-picker';
import { Skeleton } from '@project/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { Empty, PageHeader } from '../../components/kit';
import { getMonthlyReport, getSectionAttendance, getStaffAttendance, saveSectionAttendance, saveStaffAttendance, type AttStatus } from '../../lib/attendance.functions';
import { meQuery, structureQuery } from '../../lib/queries';
import { fromIso, toIso, todayIso } from '../../lib/util';

export const Route = createFileRoute('/_app/attendance')({
  head: () => ({ meta: [{ title: 'Attendance | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: Attendance,
});

const OPTS: { s: AttStatus; short: string; on: string }[] = [
  { s: 'Present', short: 'P', on: 'bg-tile-green text-white border-tile-green' },
  { s: 'Absent', short: 'A', on: 'bg-tile-red text-white border-tile-red' },
  { s: 'Leave', short: 'E', on: 'bg-tile-orange text-white border-tile-orange' },
  { s: 'Late', short: 'Lt', on: 'bg-tile-cyan text-white border-tile-cyan' },
];

function useMySections() {
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  return useMemo(() => ['Teacher', 'Homeroom Teacher'].includes(me.staff?.role ?? '') ? st.sections.filter(s => s.teacherId === me.staff?.id) : st.sections, [st, me]);
}

function Attendance() {
  const { data: me } = useSuspenseQuery(meQuery);
  const admin = me.staff?.role === 'Super Admin';
  return (
    <div>
      <PageHeader title="Manage Attendance" icon={CalendarCheck} />
      <Tabs defaultValue="students">
        <TabsList className="mb-4"><TabsTrigger value="students">Student attendance</TabsTrigger>{admin && <TabsTrigger value="staff">Staff attendance</TabsTrigger>}<TabsTrigger value="report">Monthly report</TabsTrigger></TabsList>
        <TabsContent value="students"><StudentAttendance /></TabsContent>
        {admin && <TabsContent value="staff"><StaffAttendanceTab /></TabsContent>}
        <TabsContent value="report"><MonthlyReport /></TabsContent>
      </Tabs>
    </div>
  );
}

function Marker({ rows, onSave, saving }: { rows: { id: string; label: string; status: AttStatus | null }[]; onSave: (m: Record<string, AttStatus>) => void; saving: boolean }) {
  const [marks, setMarks] = useState<Record<string, AttStatus>>({});
  useEffect(() => setMarks(Object.fromEntries(rows.filter(r => r.status).map(r => [r.id, r.status!]))), [rows]);
  const counts = OPTS.map(o => ({ ...o, n: Object.values(marks).filter(v => v === o.s).length }));
  if (!rows.length) return <Empty text="No one to mark here." />;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {counts.map(c => <div key={c.s} className={cn('rounded-lg p-3 text-sm font-medium', c.on)}>{c.s === 'Leave' ? 'Excused' : c.s} {c.n}</div>)}
        <Button variant="outline" className="h-full" onClick={() => setMarks(Object.fromEntries(rows.map(r => [r.id, 'Present' as AttStatus])))}>Mark all present</Button>
      </div>
      <div className="divide-y rounded-lg border bg-card">
        {rows.map(r => (
          <div key={r.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <span>{r.label}</span>
            <div className="flex gap-1">
              {OPTS.map(o => (
                <button key={o.s} title={o.s === 'Leave' ? 'Excused absence' : o.s} onClick={() => setMarks(m => ({ ...m, [r.id]: o.s }))} className={cn('min-w-9 rounded border px-2.5 py-1 text-xs font-semibold', marks[r.id] === o.s ? o.on : 'hover:bg-muted')}>{o.short}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-3">
        <span className="text-sm text-muted-foreground">{Object.keys(marks).length} / {rows.length} marked</span>
        <Button disabled={saving || !Object.keys(marks).length} onClick={() => onSave(marks)}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save attendance</Button>
      </div>
    </div>
  );
}

function StudentAttendance() {
  const sections = useMySections();
  const [section, setSection] = useState(sections[0]?.id ?? '');
  const [date, setDate] = useState(todayIso());
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['attendance', 'section', section, date], queryFn: () => getSectionAttendance({ data: { sectionId: section, date } }), enabled: !!section });
  const rows = useMemo(() => (data ?? []).map(s => ({ id: s.id, label: `${s.admissionNumber} · ${s.name}`, status: s.status })), [data]);
  const save = useMutation({
    mutationFn: (m: Record<string, AttStatus>) => saveSectionAttendance({ data: { sectionId: section, date, marks: Object.entries(m).map(([studentId, status]) => ({ studentId, status })) } }),
    onSuccess: async () => { toast.success('Attendance saved'); await qc.invalidateQueries({ queryKey: ['attendance'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); },
    onError: e => toast.error(e.message),
  });
  if (!sections.length) return <Empty text="You are not class teacher of any section yet." />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Select value={section} onValueChange={setSection}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select>
        <div className="w-52"><DatePicker value={fromIso(date)} onChange={d => d && setDate(toIso(d))} /></div>
      </div>
      {isLoading ? <Skeleton className="h-64" /> : <Marker rows={rows} saving={save.isPending} onSave={m => save.mutate(m)} />}
    </div>
  );
}

function StaffAttendanceTab() {
  const [date, setDate] = useState(todayIso());
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['attendance', 'staff', date], queryFn: () => getStaffAttendance({ data: { date } }) });
  const rows = useMemo(() => (data ?? []).map(s => ({ id: s.id, label: `${s.name} · ${s.role}`, status: s.status })), [data]);
  const save = useMutation({
    mutationFn: (m: Record<string, AttStatus>) => saveStaffAttendance({ data: { date, marks: Object.entries(m).map(([staffId, status]) => ({ staffId, status })) } }),
    onSuccess: async () => { toast.success('Staff attendance saved'); await qc.invalidateQueries({ queryKey: ['attendance'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      <div className="w-52"><DatePicker value={fromIso(date)} onChange={d => d && setDate(toIso(d))} /></div>
      {isLoading ? <Skeleton className="h-64" /> : <Marker rows={rows} saving={save.isPending} onSave={m => save.mutate(m)} />}
    </div>
  );
}

const CELL: Record<string, string> = { Present: 'bg-tile-green', Absent: 'bg-tile-red', Leave: 'bg-tile-orange', Late: 'bg-tile-cyan' };
function MonthlyReport() {
  const sections = useMySections();
  const [section, setSection] = useState(sections[0]?.id ?? '');
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const { data, isLoading } = useQuery({ queryKey: ['attendance', 'report', section, month], queryFn: () => getMonthlyReport({ data: { sectionId: section, month } }), enabled: !!section && /^\d{4}-\d{2}$/.test(month) });
  if (!sections.length) return <Empty text="No sections assigned." />;
  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap gap-2">
        <Select value={section} onValueChange={setSection}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select>
        <Input type="month" className="w-44" value={month} onChange={e => setMonth(e.target.value)} />
        <Button variant="outline" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
      </div>
      {isLoading || !data ? <Skeleton className="h-64" /> : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="text-xs">
            <thead className="bg-primary text-primary-foreground"><tr><th className="sticky left-0 bg-primary px-3 py-2 text-left">Student</th>{Array.from({ length: data.days }, (_, i) => <th key={i} className="w-7 py-2">{i + 1}</th>)}<th className="px-3">%</th></tr></thead>
            <tbody>{data.rows.map(r => {
              const marked = Object.values(r.days); const p = marked.filter(x => x === 'Present' || x === 'Late').length;
              return (
                <tr key={r.id} className="border-t">
                  <td className="sticky left-0 whitespace-nowrap bg-card px-3 py-1.5">{r.name}</td>
                  {Array.from({ length: data.days }, (_, i) => <td key={i} className="p-0.5 text-center">{r.days[i + 1] ? <span className={cn('block rounded py-0.5 text-white', CELL[r.days[i + 1]])}>{r.days[i + 1][0]}</span> : ''}</td>)}
                  <td className="px-3 font-semibold">{marked.length ? Math.round((p / marked.length) * 100) : 0}%</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
