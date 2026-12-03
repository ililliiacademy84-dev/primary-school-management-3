import { useState } from 'react';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { ConfirmDelete } from '../ConfirmDelete';
import { Empty, StatusBadge } from '../kit';
import { deleteExam, listExams, listGrades, saveExam } from '../../lib/academics.functions';
import { meQuery } from '../../lib/queries';
import { dateLabel, fromIso, toIso } from '../../lib/util';

export const examsQuery = queryOptions({ queryKey: ['exams'], queryFn: () => listExams() });
export const gradesQuery = queryOptions({ queryKey: ['gradeScale'], queryFn: () => listGrades() });
type Exam = Awaited<ReturnType<typeof listExams>>[number];

export function ExamsList({ canEdit }: { canEdit: boolean }) {
  const { data } = useSuspenseQuery(examsQuery);
  const [edit, setEdit] = useState<Partial<Exam> | null>(null);
  const [del, setDel] = useState<Exam | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => deleteExam({ data: { id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['exams'] }); setDel(null); toast.success('Exam deleted'); }, onError: e => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      {canEdit && <Button onClick={() => setEdit({ kind: 'Term Exam', totalMarks: 100 })}><Plus className="mr-1.5 h-4 w-4" />New exam / test</Button>}
      {data.length === 0 ? <Empty text="No exams yet." /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map(e => (
            <div key={e.id} className="rounded-lg border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div><div className="font-semibold">{e.name}</div><div className="text-xs text-muted-foreground">Session {e.session} · starts {dateLabel(e.startDate)} · out of {e.totalMarks}</div></div>
                <StatusBadge status={e.kind === 'Final' ? 'Graduated' : e.kind === 'Test' ? 'Late' : 'New'} />
              </div>
              <div className="mt-1 text-xs font-medium">{e.kind}</div>
              {canEdit && <div className="mt-2 flex gap-1">
                <Button size="sm" variant="outline" onClick={() => setEdit(e)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => setDel(e)}><Trash2 className="mr-1 h-3.5 w-3.5" />Delete</Button>
              </div>}
            </div>
          ))}
        </div>
      )}
      {edit && <ExamDialog initial={edit} onClose={() => setEdit(null)} />}
      <ConfirmDelete open={!!del} title={`Delete ${del?.name}?`} description="All marks entered for this exam will also be deleted." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

function ExamDialog({ initial, onClose }: { initial: Partial<Exam>; onClose: () => void }) {
  const { data: me } = useSuspenseQuery(meQuery);
  const [v, setV] = useState({ name: initial.name ?? '', kind: initial.kind ?? 'Term Exam', session: initial.session ?? me.session, startDate: initial.startDate?.slice(0, 10) ?? null, totalMarks: initial.totalMarks ?? 100 });
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveExam({ data: { id: initial.id, ...v } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['exams'] }); toast.success('Exam saved'); onClose(); }, onError: e => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{initial.id ? 'Edit exam' : 'New exam / test'}</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>Name</Label><Input value={v.name} onChange={e => setV({ ...v, name: e.target.value })} placeholder="Term 1 Exam" /></div>
          <div className="space-y-1.5"><Label>Type</Label><Select value={v.kind} onValueChange={k => setV({ ...v, kind: k as 'Test' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['Term Exam', 'Test', 'Final'].map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Out of (per subject)</Label><Input type="number" value={v.totalMarks} onChange={e => setV({ ...v, totalMarks: Number(e.target.value) || 0 })} /></div>
          <div className="space-y-1.5"><Label>Session</Label><Input value={v.session} onChange={e => setV({ ...v, session: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Start date</Label><DatePicker value={fromIso(v.startDate)} onChange={d => setV({ ...v, startDate: d ? toIso(d) : null })} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={v.name.trim().length < 2 || v.totalMarks <= 0 || save.isPending} onClick={() => save.mutate()}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
