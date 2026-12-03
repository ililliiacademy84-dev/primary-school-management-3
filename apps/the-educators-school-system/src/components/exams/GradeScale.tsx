import { useState } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { deleteGrade, saveGrade } from '../../lib/academics.functions';
import { gradesQuery } from './ExamsList';

export function GradeScale({ canEdit }: { canEdit: boolean }) {
  const { data } = useSuspenseQuery(gradesQuery);
  const [draft, setDraft] = useState({ grade: '', minPercent: 0, remark: '' });
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['gradeScale'] });
  const save = useMutation({
    mutationFn: (v: { id?: string; grade: string; minPercent: number; remark: string }) => saveGrade({ data: v }),
    onSuccess: async (_d, v) => { await done(); if (!v.id) setDraft({ grade: '', minPercent: 0, remark: '' }); toast.success('Grade saved'); }, onError: e => toast.error(e.message),
  });
  const remove = useMutation({ mutationFn: (id: string) => deleteGrade({ data: { id } }), onSuccess: done, onError: e => toast.error(e.message) });
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm text-muted-foreground">A student gets the highest grade whose minimum percentage they reach. Grades apply as marks are typed.</p>
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="grid grid-cols-[80px_120px_1fr_40px] gap-2 bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"><span>Grade</span><span>From %</span><span>Remark</span><span /></div>
        {data.map((g, i) => (
          <div key={g.id} className="grid grid-cols-[80px_120px_1fr_40px] items-center gap-2 border-t px-3 py-2 text-sm">
            <span className="font-semibold">{g.grade}</span>
            <span>{g.minPercent}% – {i === 0 ? 100 : data[i - 1].minPercent - 1}%</span>
            <span>{g.remark}</span>
            {canEdit && <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => remove.mutate(g.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}
          </div>
        ))}
      </div>
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Input className="w-20" placeholder="A+" value={draft.grade} onChange={e => setDraft({ ...draft, grade: e.target.value })} />
          <Input className="w-24" type="number" min={0} max={100} value={draft.minPercent} onChange={e => setDraft({ ...draft, minPercent: Number(e.target.value) || 0 })} />
          <Input className="flex-1" placeholder="Remark" value={draft.remark} onChange={e => setDraft({ ...draft, remark: e.target.value })} />
          <Button disabled={!draft.grade.trim() || save.isPending} onClick={() => save.mutate(draft)}><Plus className="mr-1 h-4 w-4" />Add</Button>
        </div>
      )}
    </div>
  );
}
