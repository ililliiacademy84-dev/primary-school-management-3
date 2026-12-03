import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Pencil, Plus, Trash2, Trophy, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Skeleton } from '@project/components/ui/skeleton';
import { cn } from '@project/components/lib/utils';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { Empty, PageHeader, StatTile } from '../../components/kit';
import { deletePlayground, listPlayground, recordPlayground, savePlayground } from '../../lib/playground.functions';
import { meQuery, structureQuery } from '../../lib/queries';
import { dateLabel, fromIso, monthLabel, toIso, todayIso } from '../../lib/util';

export const Route = createFileRoute('/_app/playground')({
  head: () => ({ meta: [{ title: 'Playground | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: PlaygroundPage,
});

type Item = Awaited<ReturnType<typeof listPlayground>>[number];
type Form = { id?: string; activity: string; activityDate: string; startTime: string; endTime: string; sectionId: string; supervisorId: string; description: string };
const shift = (m: string, by: number) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + by, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const STATUS_BG = { Scheduled: 'bg-tile-blue', Completed: 'bg-tile-green', Cancelled: 'bg-tile-gray' } as const;

function PlaygroundPage() {
  const { t } = useTranslation();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const { data = [], isLoading } = useQuery({ queryKey: ['playground', month], queryFn: () => listPlayground({ data: { month } }), placeholderData: keepPreviousData });
  const [edit, setEdit] = useState<Form | null>(null);
  const [rec, setRec] = useState<Item | null>(null);
  const [del, setDel] = useState<Item | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({ mutationFn: (id: string) => deletePlayground({ data: { id } }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['playground'] }); setDel(null); }, onError: e => toast.error(e.message) });
  const isTeacher = ['Teacher', 'Homeroom Teacher'].includes(me.staff?.role ?? '');
  const canEdit = (i: Item) => !isTeacher || i.mine;
  const byDay = useMemo(() => Object.entries(data.reduce<Record<string, Item[]>>((a, i) => ((a[i.activityDate] ??= []).push(i), a), {})).sort(), [data]);
  const name = (id: string) => st.staff.find(s => s.id === id)?.name ?? '—';
  const sec = (id: string) => st.sections.find(s => s.id === id)?.label ?? '—';
  const today = todayIso();
  return (
    <div>
      <PageHeader title={t('play.title')} icon={Trophy}>
        <Button onClick={() => setEdit({ activity: '', activityDate: today, startTime: '10:00', endTime: '10:45', sectionId: '', supervisorId: isTeacher ? me.staff!.id : '', description: '' })}><Plus className="me-1.5 h-4 w-4" />{t('play.add')}</Button>
      </PageHeader>
      <div className="mb-4 flex items-center gap-2">
        <Button size="icon" variant="outline" onClick={() => setMonth(shift(month, -1))}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Button>
        <div className="min-w-32 text-center font-semibold">{monthLabel(month)}</div>
        <Button size="icon" variant="outline" onClick={() => setMonth(shift(month, 1))}><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile value={data.length} label="Activities this month" color="gray" icon={CalendarDays} />
        <StatTile value={data.filter(i => i.status === 'Completed').length} label="Completed" color="green" icon={CheckCircle2} />
        <StatTile value={data.reduce((a, i) => a + i.participants, 0)} label={t('play.participants')} color="blue" icon={Users} />
        <StatTile value={data.filter(i => i.incidentNotes.trim()).length} label="Incidents" color="red" icon={Trophy} />
      </div>
      {isLoading ? <Skeleton className="h-60" /> : byDay.length === 0 ? <Empty text="No playground activities this month." /> : (
        <div className="space-y-4">
          {byDay.map(([day, items]) => (
            <div key={day} className="rounded-lg border bg-card shadow-sm">
              <div className={cn('rounded-t-lg px-4 py-2 text-sm font-semibold', day === today ? 'bg-primary text-primary-foreground' : 'bg-muted')}>{dateLabel(day)}</div>
              {items.sort((a, b) => a.startTime.localeCompare(b.startTime)).map(i => (
                <div key={i.id} className="flex flex-wrap items-center gap-3 border-b px-4 py-3 text-sm last:border-0">
                  <span className="flex w-28 items-center gap-1.5 font-medium"><Clock className="h-3.5 w-3.5 text-muted-foreground" />{i.startTime}–{i.endTime}</span>
                  <div className="min-w-48 flex-1">
                    <div className="font-semibold">{i.activity}</div>
                    <div className="text-xs text-muted-foreground">{sec(i.sectionId)} · {t('play.supervisor')}: {name(i.supervisorId)}{i.status === 'Completed' && ` · ${i.participants} ${t('play.participants').toLowerCase()}`}</div>
                    {i.incidentNotes && <div className="mt-1 text-xs text-destructive">⚠ {i.incidentNotes}</div>}
                  </div>
                  <span className={cn('rounded px-2 py-0.5 text-xs text-white', STATUS_BG[i.status])}>{i.status}</span>
                  {canEdit(i) && <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => setRec(i)}>{t('play.complete')}</Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEdit(i)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => setDel(i)}><Trash2 className="h-4 w-4" /></Button>
                  </div>}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {edit && <ScheduleDialog initial={edit} lockSupervisor={isTeacher} onClose={() => setEdit(null)} />}
      {rec && <RecordDialog item={rec} onClose={() => setRec(null)} />}
      <ConfirmDelete open={!!del} title={`Delete “${del?.activity}”?`} description="The schedule and its record are removed." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

function ScheduleDialog({ initial, lockSupervisor, onClose }: { initial: Form; lockSupervisor: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: st } = useSuspenseQuery(structureQuery);
  const [v, setV] = useState<Form>(initial);
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: () => savePlayground({ data: v }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['playground'] }); toast.success(t('msg.saved')); onClose(); }, onError: e => toast.error(e.message) });
  const valid = v.activity.trim().length >= 2 && v.sectionId && v.supervisorId && v.endTime > v.startTime;
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{v.id ? t('common.edit') : t('play.add')}</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>{t('play.activity')}</Label><Input value={v.activity} onChange={e => setV({ ...v, activity: e.target.value })} placeholder="Football drills" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>{t('play.date')}</Label><DatePicker value={fromIso(v.activityDate)} onChange={d => d && setV({ ...v, activityDate: toIso(d) })} /></div>
          <div className="space-y-1.5"><Label>Start</Label><Input type="time" value={v.startTime} onChange={e => setV({ ...v, startTime: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>End</Label><Input type="time" value={v.endTime} onChange={e => setV({ ...v, endTime: e.target.value })} />{v.endTime <= v.startTime && <p className="text-xs text-destructive">End must be after start</p>}</div>
          <div className="space-y-1.5"><Label>Class / section</Label><Select value={v.sectionId || undefined} onValueChange={x => setV({ ...v, sectionId: x })}><SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger><SelectContent>{st.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>{t('play.supervisor')}</Label><Select disabled={lockSupervisor} value={v.supervisorId || undefined} onValueChange={x => setV({ ...v, supervisorId: x })}><SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger><SelectContent>{st.staff.filter(s => s.active).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Description</Label><Textarea rows={2} value={v.description} onChange={e => setV({ ...v, description: e.target.value })} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button disabled={!valid || save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecordDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: st } = useSuspenseQuery(structureQuery);
  const strength = st.sections.find(s => s.id === item.sectionId)?.strength ?? 0;
  const [v, setV] = useState({ status: item.status === 'Scheduled' ? 'Completed' : item.status, participants: item.participants || strength, incidentNotes: item.incidentNotes });
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: () => recordPlayground({ data: { id: item.id, ...v } }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['playground'] }); toast.success(t('msg.saved')); onClose(); }, onError: e => toast.error(e.message) });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item.activity}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Status</Label><Select value={v.status} onValueChange={x => setV({ ...v, status: x as typeof v.status })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['Scheduled', 'Completed', 'Cancelled'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>{t('play.participants')} (section has {strength})</Label><Input type="number" min={0} value={v.participants} onChange={e => setV({ ...v, participants: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} /></div>
          <div className="space-y-1.5"><Label>{t('play.incident')}</Label><Textarea rows={3} value={v.incidentNotes} onChange={e => setV({ ...v, incidentNotes: e.target.value })} placeholder="Leave empty if nothing happened" /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
