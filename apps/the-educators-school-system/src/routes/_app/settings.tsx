import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Plus, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Switch } from '@project/components/ui/switch';
import { DatePicker } from '@project/components/ui/date-picker';
import { PageHeader } from '../../components/kit';
import { saveSettings } from '../../lib/core.functions';
import { deleteYear, listYears, saveYear } from '../../lib/years.functions';
import { meQuery } from '../../lib/queries';
import { dateLabel, fromIso, toIso } from '../../lib/util';

const yearsQuery = queryOptions({ queryKey: ['academicYears'], queryFn: () => listYears() });

export const Route = createFileRoute('/_app/settings')({
  head: () => ({ meta: [{ title: 'Settings | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(yearsQuery),
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useTranslation();
  const { data } = useSuspenseQuery(meQuery);
  const [v, setV] = useState({ session: data.session, schoolName: data.schoolName, ppsName: data.ppsName });
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveSettings({ data: v }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['staff', 'me'] }); toast.success(t('msg.saved')); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="space-y-6">
      <PageHeader title={t('nav.settings')} icon={Settings} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border bg-card p-5 shadow-sm">
          <h2 className="font-semibold">General</h2>
          <div className="space-y-1.5"><Label>School name</Label><Input value={v.schoolName} onChange={e => setV({ ...v, schoolName: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Current session</Label><Input value={v.session} onChange={e => setV({ ...v, session: e.target.value })} placeholder="2026-2027" /></div>
          <div className="space-y-1.5"><Label>Full name of “PPS”</Label><Input value={v.ppsName} onChange={e => setV({ ...v, ppsName: e.target.value })} /></div>
          <Button disabled={v.schoolName.trim().length < 2 || v.session.trim().length < 4 || v.ppsName.trim().length < 2 || save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
        </div>
        <YearsPanel />
      </div>
    </div>
  );
}

function YearsPanel() {
  const { t } = useTranslation();
  const { data: years } = useSuspenseQuery(yearsQuery);
  const [f, setF] = useState({ name: '', start: '', end: '', current: false });
  const qc = useQueryClient();
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['academicYears'] }), qc.invalidateQueries({ queryKey: ['staff', 'me'] })]);
  const add = useMutation({
    mutationFn: () => saveYear({ data: { name: f.name, startDate: f.start, endDate: f.end, isCurrent: f.current } }),
    onSuccess: async () => { await refresh(); setF({ name: '', start: '', end: '', current: false }); toast.success(t('msg.saved')); },
    onError: e => toast.error(e.message),
  });
  const makeCurrent = useMutation({
    mutationFn: (y: (typeof years)[number]) => saveYear({ data: { id: y.id, name: y.name, startDate: y.startDate ?? '', endDate: y.endDate ?? '', isCurrent: true } }),
    onSuccess: refresh, onError: e => toast.error(e.message),
  });
  const del = useMutation({ mutationFn: (id: string) => deleteYear({ data: { id } }), onSuccess: refresh, onError: e => toast.error(e.message) });
  return (
    <div className="space-y-4 rounded-lg border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">Academic years</h2>
      {years.length === 0 && <p className="text-sm text-muted-foreground">No academic years yet.</p>}
      {years.map(y => (
        <div key={y.id} className="flex items-center justify-between border-b pb-2 text-sm">
          <div><div className="font-medium">{y.name} {y.isCurrent && <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">Current</span>}</div>
            <div className="text-xs text-muted-foreground">{dateLabel(y.startDate)} – {dateLabel(y.endDate)}</div></div>
          <div className="flex gap-1">
            {!y.isCurrent && <Button size="sm" variant="outline" onClick={() => makeCurrent.mutate(y)}>Make current</Button>}
            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => del.mutate(y.id)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
      ))}
      <div className="grid gap-3 sm:grid-cols-3">
        <Input placeholder="2027-2028" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <DatePicker value={fromIso(f.start)} onChange={d => setF({ ...f, start: d ? toIso(d) : '' })} />
        <DatePicker value={fromIso(f.end)} onChange={d => setF({ ...f, end: d ? toIso(d) : '' })} />
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm"><Switch checked={f.current} onCheckedChange={c => setF({ ...f, current: c })} />Set as current</label>
        <Button disabled={f.name.length < 4 || !f.start || !f.end || add.isPending} onClick={() => add.mutate()}><Plus className="mr-1.5 h-4 w-4" />Add year</Button>
      </div>
    </div>
  );
}
