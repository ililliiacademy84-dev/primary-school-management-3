import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CalendarClock, CheckCircle2, HeartPulse, MoreVertical, Plus, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { DataTable } from '../../components/DataTable';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { PageHeader, StatTile } from '../../components/kit';
import { completeFollowUp, deleteHealthRecord, listHealthRecords, saveHealthRecord, type HealthInput } from '../../lib/health.functions';
import { studentsQuery } from '../../lib/queries';
import { dateLabel, fromIso, toIso, todayIso } from '../../lib/util';

const healthQuery = queryOptions({ queryKey: ['healthRecords'], queryFn: () => listHealthRecords({ data: {} }) });

export const Route = createFileRoute('/_app/health')({
  head: () => ({ meta: [{ title: 'Health Monitoring | The Educators' }] }),
  loader: ({ context }) => Promise.all([context.queryClient.query(healthQuery), context.queryClient.query(studentsQuery)]),
  component: HealthPage,
});

type Rec = Awaited<ReturnType<typeof listHealthRecords>>[number];
const TYPES = ['Condition', 'Allergy', 'Medical History', 'Examination', 'Incident'] as const;
const SEV = { Low: 'bg-tile-green', Medium: 'bg-tile-orange', High: 'bg-tile-red' } as Record<string, string>;

function HealthPage() {
  const { t } = useTranslation();
  const { data } = useSuspenseQuery(healthQuery);
  const [edit, setEdit] = useState<(Partial<HealthInput> & { id?: string }) | null>(null);
  const [follow, setFollow] = useState<Rec | null>(null);
  const [del, setDel] = useState<Rec | null>(null);
  const [type, setType] = useState('all');
  const qc = useQueryClient();
  const remove = useMutation({ mutationFn: (id: string) => deleteHealthRecord({ data: { id } }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['healthRecords'] }); setDel(null); toast.success(t('msg.deleted')); }, onError: e => toast.error(e.message) });
  const today = todayIso();
  const due = data.filter(r => r.followUpDate && !r.followUpDone && r.followUpDate <= today);
  const rows = type === 'all' ? data : data.filter(r => r.recordType === type);
  const columns = useMemo<ColumnDef<Rec>[]>(() => [
    { accessorKey: 'recordDate', header: 'Date', cell: c => dateLabel(c.row.original.recordDate) },
    { accessorKey: 'studentName', header: t('health.student'), cell: c => <span>{c.row.original.studentName} <span className="text-xs text-muted-foreground">#{c.row.original.admissionNumber}</span></span> },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'recordType', header: t('health.type') },
    { accessorKey: 'severity', header: t('health.severity'), cell: c => <span className={cn('rounded px-2 py-0.5 text-xs text-white', SEV[c.row.original.severity])}>{c.row.original.severity}</span> },
    { accessorKey: 'healthStatus', header: t('health.status') },
    { id: 'fu', header: t('health.followupDate'), accessorFn: r => r.followUpDate ?? '', cell: c => c.row.original.followUpDate ? <span className={cn(!c.row.original.followUpDone && c.row.original.followUpDate! <= today && 'font-semibold text-destructive')}>{dateLabel(c.row.original.followUpDate)}{c.row.original.followUpDone && ' ✓'}</span> : '—' },
    { accessorKey: 'emergency', header: 'Emergency contact' },
    { id: 'a', header: '', cell: ({ row: { original: r } }) => (
      <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEdit({ ...r, recordType: r.recordType as HealthInput['recordType'], severity: r.severity as HealthInput['severity'], healthStatus: r.healthStatus as HealthInput['healthStatus'], recordDate: r.recordDate ?? today })}>{t('common.edit')}</DropdownMenuItem>
          {r.followUpDate && !r.followUpDone && <DropdownMenuItem onClick={() => setFollow(r)}>{t('health.done')}</DropdownMenuItem>}
          <DropdownMenuItem className="text-destructive" onClick={() => setDel(r)}>{t('common.delete')}</DropdownMenuItem>
        </DropdownMenuContent></DropdownMenu>
    ) },
  ], [t, today]);
  return (
    <div>
      <PageHeader title={t('health.title')} icon={HeartPulse}><Button onClick={() => setEdit({ recordDate: today, recordType: 'Examination', severity: 'Low', healthStatus: 'Healthy' })}><Plus className="me-1.5 h-4 w-4" />{t('health.add')}</Button></PageHeader>
      <div className="mb-4 flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-foreground"><ShieldAlert className="h-4 w-4 text-primary" />Confidential. Only health staff can open these records, and every view and change is written to the audit log.</div>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile value={data.length} label="Total records" color="gray" icon={HeartPulse} />
        <StatTile value={data.filter(r => r.healthStatus === 'Under Treatment' || r.healthStatus === 'Under Observation').length} label="Active cases" color="orange" icon={AlertTriangle} />
        <StatTile value={data.filter(r => r.severity === 'High').length} label="High severity" color="red" icon={ShieldAlert} />
        <StatTile value={due.length} label={t('health.followups')} color="blue" icon={CalendarClock} />
      </div>
      {due.length > 0 && (
        <div className="mb-5 rounded-lg border bg-card p-4 shadow-sm">
          <div className="mb-2 font-semibold">{t('health.followups')}</div>
          {due.map(r => (
            <div key={r.id} className="flex items-center justify-between border-b py-2 text-sm last:border-0">
              <span><b>{r.studentName}</b> — {r.title} <span className="text-muted-foreground">({dateLabel(r.followUpDate)})</span></span>
              <Button size="sm" variant="outline" onClick={() => setFollow(r)}><CheckCircle2 className="me-1.5 h-4 w-4" />{t('health.done')}</Button>
            </div>
          ))}
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-2">{['all', ...TYPES].map(x => <Button key={x} size="sm" variant={type === x ? 'default' : 'outline'} onClick={() => setType(x)}>{x === 'all' ? t('common.all') : x}</Button>)}</div>
      <DataTable data={rows} columns={columns} searchPlaceholder={t('common.search')} />
      {edit && <HealthDialog initial={edit} onClose={() => setEdit(null)} />}
      {follow && <FollowDialog rec={follow} onClose={() => setFollow(null)} />}
      <ConfirmDelete open={!!del} title={`Delete “${del?.title}”?`} description="The record is removed; the deletion is kept in the audit log." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

const schema = z.object({ studentId: z.string().min(1, { error: 'Choose a student' }), title: z.string().min(2, { error: 'Enter a short title' }) });

function HealthDialog({ initial, onClose }: { initial: Partial<HealthInput> & { id?: string }; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: students } = useSuspenseQuery(studentsQuery);
  const [v, setV] = useState({ studentId: '', title: '', details: '', actionTaken: '', followUpDate: null as string | null, ...initial } as HealthInput & { id?: string });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: () => saveHealthRecord({ data: v }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['healthRecords'] }); toast.success(t('msg.saved')); onClose(); }, onError: e => toast.error(e.message) });
  const submit = () => { const r = schema.safeParse(v); if (!r.success) return setErrors(Object.fromEntries(r.error.issues.map(i => [String(i.path[0]), i.message]))); save.mutate(); };
  const sel = (k: 'recordType' | 'severity' | 'healthStatus', opts: readonly string[], label: string) => (
    <div className="space-y-1.5"><Label>{label}</Label><Select value={v[k]} onValueChange={x => setV({ ...v, [k]: x })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{opts.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>
  );
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{v.id ? t('common.edit') : t('health.add')}</DialogTitle><DialogDescription>Conditions, allergies, history, examinations and incidents.</DialogDescription></DialogHeader>
        <div className="grid max-h-[65vh] gap-3 overflow-y-auto sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>{t('health.student')}</Label>
            <Select value={v.studentId || undefined} onValueChange={x => setV({ ...v, studentId: x })}><SelectTrigger><SelectValue placeholder="Choose student…" /></SelectTrigger>
              <SelectContent>{students.filter(s => s.status === 'Active').map(s => <SelectItem key={s.id} value={s.id}>{s.fullName} (#{s.admissionNumber})</SelectItem>)}</SelectContent></Select>
            {errors.studentId && <p className="text-xs text-destructive">{errors.studentId}</p>}</div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Title</Label><Input value={v.title} onChange={e => setV({ ...v, title: e.target.value })} placeholder="Peanut allergy" />{errors.title && <p className="text-xs text-destructive">{errors.title}</p>}</div>
          {sel('recordType', TYPES, t('health.type'))}
          <div className="space-y-1.5"><Label>Date</Label><DatePicker value={fromIso(v.recordDate)} onChange={d => d && setV({ ...v, recordDate: toIso(d) })} /></div>
          {sel('severity', ['Low', 'Medium', 'High'], t('health.severity'))}
          {sel('healthStatus', ['Healthy', 'Under Observation', 'Under Treatment', 'Recovered'], t('health.status'))}
          <div className="space-y-1.5 sm:col-span-2"><Label>{t('health.details')}</Label><Textarea rows={3} value={v.details} onChange={e => setV({ ...v, details: e.target.value })} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>{t('health.action')}</Label><Textarea rows={2} value={v.actionTaken} onChange={e => setV({ ...v, actionTaken: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>{t('health.followupDate')}</Label><DatePicker value={fromIso(v.followUpDate)} onChange={d => setV({ ...v, followUpDate: d ? toIso(d) : null })} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button disabled={save.isPending} onClick={submit}>{t('common.save')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FollowDialog({ rec, onClose }: { rec: Rec; onClose: () => void }) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const [next, setNext] = useState<string | null>(null);
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: () => completeFollowUp({ data: { id: rec.id, note, nextDate: next } }), onSuccess: async () => { await Promise.all([qc.invalidateQueries({ queryKey: ['healthRecords'] }), qc.invalidateQueries({ queryKey: ['notifications'] })]); toast.success(t('msg.saved')); onClose(); }, onError: e => toast.error(e.message) });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Follow-up: {rec.studentName}</DialogTitle><DialogDescription>{rec.title}</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Outcome note</Label><Textarea rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Checked, symptoms improved…" /></div>
          <div className="space-y-1.5"><Label>Schedule another follow-up (optional)</Label><DatePicker value={fromIso(next)} onChange={d => setNext(d ? toIso(d) : null)} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>{next ? 'Save & reschedule' : t('health.done')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
