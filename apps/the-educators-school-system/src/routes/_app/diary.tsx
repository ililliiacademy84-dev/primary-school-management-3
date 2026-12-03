import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { NotebookPen, Plus, Printer, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty, PageHeader } from '../../components/kit';
import { Picker } from '../../components/exams/MarksEntry';
import { deleteDiary, listDiary, saveDiary } from '../../lib/school.functions';
import { meQuery, structureQuery } from '../../lib/queries';
import { dateLabel, fromIso, toIso, todayIso } from '../../lib/util';

export const Route = createFileRoute('/_app/diary')({
  head: () => ({ meta: [{ title: 'Homework Diary | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: Diary,
});

function Diary() {
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const tid = ['Teacher', 'Homeroom Teacher'].includes(me.staff?.role ?? '') ? me.staff?.id ?? null : null;
  const [date, setDate] = useState(todayIso());
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [task, setTask] = useState('');
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['homeworkDiary', date], queryFn: () => listDiary({ data: { date } }) });
  const sections = useMemo(() => tid ? st.sections.filter(s => s.teacherId === tid || st.subjects.some(x => x.classId === s.classId && x.teacherId === tid)) : st.sections, [st, tid]);
  const classId = st.sections.find(s => s.id === sectionId)?.classId;
  const isClassTeacher = st.sections.find(s => s.id === sectionId)?.teacherId === tid;
  const subjects = st.subjects.filter(s => s.classId === classId && (!tid || isClassTeacher || s.teacherId === tid));
  const label = (id: string) => st.sections.find(s => s.id === id)?.label ?? '';
  const subName = (id: string) => st.subjects.find(s => s.id === id)?.name ?? '';
  const mySec = new Set(sections.map(s => s.id));
  const entries = (data ?? []).filter(d => !tid || mySec.has(d.sectionId));
  const done = () => qc.invalidateQueries({ queryKey: ['homeworkDiary'] }).then(() => qc.invalidateQueries({ queryKey: ['dashboard'] }));
  const add = useMutation({ mutationFn: () => saveDiary({ data: { date, sectionId, subjectId, task } }), onSuccess: async () => { await done(); setTask(''); toast.success('Diary added'); }, onError: e => toast.error(e.message) });
  const remove = useMutation({ mutationFn: (id: string) => deleteDiary({ data: { id } }), onSuccess: done, onError: e => toast.error(e.message) });
  const grouped = entries.reduce<Record<string, typeof entries>>((a, d) => ({ ...a, [d.sectionId]: [...(a[d.sectionId] ?? []), d] }), {});
  return (
    <div className="space-y-4">
      <PageHeader title="Daily Homework Diary" icon={NotebookPen}>
        <div className="w-52"><DatePicker value={fromIso(date)} onChange={d => d && setDate(toIso(d))} /></div>
        <Button variant="outline" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
      </PageHeader>
      <div className="no-print space-y-2 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap gap-2">
          <Picker value={sectionId} onChange={v => { setSectionId(v); setSubjectId(''); }} items={sections.map(s => ({ id: s.id, name: s.label }))} placeholder="Class / section" />
          <Picker value={subjectId} onChange={setSubjectId} items={subjects} placeholder="Subject" />
        </div>
        <Textarea rows={2} placeholder="e.g. Exercise 4B, questions 1–10" value={task} onChange={e => setTask(e.target.value)} />
        <div className="flex justify-end"><Button disabled={!sectionId || !subjectId || task.trim().length < 2 || add.isPending} onClick={() => add.mutate()}><Plus className="mr-1.5 h-4 w-4" />Add entry</Button></div>
      </div>
      <h2 className="font-semibold">Diary for {dateLabel(date)}</h2>
      {isLoading ? <Skeleton className="h-40" /> : !entries.length ? <Empty text="No diary entries for this day." /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {Object.entries(grouped).map(([sid, list]) => (
            <div key={sid} className="overflow-hidden rounded-lg border bg-card">
              <div className="bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">{label(sid)}</div>
              <ul className="divide-y">{list.map(d => (
                <li key={d.id} className="flex items-start justify-between gap-2 px-4 py-2 text-sm">
                  <div><span className="font-medium">{subName(d.subjectId)}:</span> {d.task}</div>
                  <Button size="icon" variant="ghost" className="no-print h-7 w-7 shrink-0 text-destructive" onClick={() => remove.mutate(d.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </li>
              ))}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
