import { useEffect, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { cn } from '@project/components/lib/utils';
import { Card, PortalTitle } from '../../../../components/StudentShell';
import { getExamPaper, submitExam } from '../../../../lib/portal.functions';

export const Route = createFileRoute('/_app/portal/exam/$id')({
  head: () => ({ meta: [{ title: 'Exam | Student Portal' }] }),
  component: Exam,
});

function Exam() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const nav = useNavigate();
  const paper = useQuery({ queryKey: ['portal', 'paper', id], queryFn: () => getExamPaper({ data: { id } }), staleTime: Infinity, retry: false });
  const [answers, setAnswers] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const submit = useMutation({
    mutationFn: () => submitExam({ data: { id, answers } }),
    onSuccess: async r => { toast.success(`Submitted — ${r.score}/${r.max} (${r.correct}/${r.total} correct)`); await qc.invalidateQueries({ queryKey: ['portal'] }); nav({ to: '/portal/exams' }); },
    onError: e => toast.error(e.message),
  });
  useEffect(() => { if (paper.data && left === null) setLeft(paper.data.minutes * 60); }, [paper.data, left]);
  useEffect(() => {
    if (left === null) return;
    if (left <= 0) { if (!submit.isPending && !submit.isSuccess) submit.mutate(); return; }
    const t = setTimeout(() => setLeft(l => (l ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  if (paper.isLoading) return <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (paper.error || !paper.data) return <Card className="mx-auto max-w-lg text-center"><p className="text-sm">{paper.error?.message ?? 'Exam not available.'}</p><Button asChild variant="outline" className="mt-3"><Link to="/portal/exams">Back to exams</Link></Button></Card>;
  const p = paper.data;
  const set = (i: number, v: string) => setAnswers(a => { const n = [...a]; n[i] = v; return n; });
  return (
    <div className="mx-auto max-w-3xl">
      <PortalTitle eyebrow={p.kind} title={p.title} sub={`${p.questions.length} questions · ${p.points} pts`}>
        <span className={cn('flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold tabular-nums', (left ?? 0) < 60 && 'text-destructive')}><Clock className="h-4 w-4" />{Math.floor((left ?? 0) / 60)}:{String((left ?? 0) % 60).padStart(2, '0')}</span>
      </PortalTitle>
      <div className="space-y-3">
        {p.questions.map((x, i) => (
          <Card key={i}>
            <div className="mb-2 font-medium">{i + 1}. {x.q}</div>
            {x.options.length ? (
              <div className="grid gap-2">{x.options.map(o => (
                <label key={o} className={cn('flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm', answers[i] === o && 'border-primary bg-primary/5')}>
                  <input type="radio" name={`q${i}`} checked={answers[i] === o} onChange={() => set(i, o)} />{o}
                </label>
              ))}</div>
            ) : <Input value={answers[i] ?? ''} onChange={e => set(i, e.target.value)} placeholder="Your answer" />}
          </Card>
        ))}
      </div>
      <div className="mt-5 flex justify-end"><Button size="lg" disabled={submit.isPending} onClick={() => submit.mutate()}>{submit.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Submit exam</Button></div>
    </div>
  );
}
