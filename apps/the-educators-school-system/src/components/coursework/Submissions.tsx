import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Paperclip } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Label } from '@project/components/ui/label';
import { Skeleton } from '@project/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Empty, StatusBadge } from '../kit';
import { listSubmissions, gradeSubmission } from '../../lib/coursework.functions';
import { dateLabel } from '../../lib/util';

type Sub = Awaited<ReturnType<typeof listSubmissions>>[number];
const STATUSES = ['Submitted', 'Accepted', 'Graded', 'Returned'] as const;

export function Submissions() {
  const { data, isLoading } = useQuery({ queryKey: ['submissions'], queryFn: () => listSubmissions() });
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Sub | null>(null);
  const rows = useMemo(() => (data ?? []).filter(s => (filter === 'all' || s.status === filter) && `${s.student} ${s.assignment}`.toLowerCase().includes(q.toLowerCase())), [data, filter, q]);
  if (isLoading) return <Skeleton className="h-64" />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input className="max-w-xs" placeholder="Search student or task…" value={q} onChange={e => setQ(e.target.value)} />
        <Select value={filter} onValueChange={setFilter}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
      </div>
      {rows.length === 0 ? <Empty text="No submissions yet." /> : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-primary text-primary-foreground"><tr>{['Student', 'Task / project', 'Submitted', 'Status', 'Score', ''].map(h => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map(s => (
              <tr key={s.id} className="border-t">
                <td className="px-3 py-2">{s.student} <span className="text-xs text-muted-foreground">#{s.admissionNumber}</span></td>
                <td className="px-3 py-2">{s.assignment} <span className="text-xs text-muted-foreground">({s.kind})</span></td>
                <td className="px-3 py-2">{dateLabel(s.submittedAt)}</td>
                <td className="px-3 py-2"><StatusBadge status={s.status} /></td>
                <td className="px-3 py-2">{s.score ?? '—'} / {s.maxScore}</td>
                <td className="px-3 py-2 text-right"><Button size="sm" variant="outline" className="h-7" onClick={() => setOpen(s)}>Review</Button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {open && <Review sub={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Review({ sub, onClose }: { sub: Sub; onClose: () => void }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>(sub.status === 'Submitted' ? 'Graded' : (sub.status as 'Graded'));
  const [score, setScore] = useState(sub.score != null ? String(sub.score) : '');
  const [grade, setGrade] = useState(sub.grade);
  const [feedback, setFeedback] = useState(sub.feedback);
  const save = useMutation({
    mutationFn: () => gradeSubmission({ data: { id: sub.id, status, score: score === '' ? null : Number(score), grade, feedback } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['submissions'] }); toast.success('Saved'); onClose(); },
    onError: e => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{sub.assignment} — {sub.student}</DialogTitle></DialogHeader>
        {sub.title && <div className="text-sm font-semibold">{sub.title}</div>}
        {sub.answer && <p className="whitespace-pre-line rounded-lg bg-muted p-3 text-sm">{sub.answer}</p>}
        {sub.link && <a href={sub.link} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm text-primary underline"><ExternalLink className="h-3.5 w-3.5" />{sub.link}</a>}
        {sub.files.map(f => <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm text-primary underline"><Paperclip className="h-3.5 w-3.5" />{f.name}</a>)}
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1"><Label>Status</Label><Select value={status} onValueChange={v => setStatus(v as 'Graded')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1"><Label>Score / {sub.maxScore}</Label><Input type="number" min={0} max={sub.maxScore} value={score} onChange={e => setScore(e.target.value)} /></div>
          <div className="space-y-1"><Label>Grade</Label><Input value={grade} onChange={e => setGrade(e.target.value)} placeholder="A-" /></div>
        </div>
        <div className="space-y-1"><Label>Feedback</Label><Textarea value={feedback} onChange={e => setFeedback(e.target.value)} /></div>
        <div className="flex justify-end"><Button disabled={save.isPending} onClick={() => save.mutate()}>Save review</Button></div>
      </DialogContent>
    </Dialog>
  );
}
