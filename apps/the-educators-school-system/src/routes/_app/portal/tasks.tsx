import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ClipboardList, Clock, Paperclip } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { cn } from '@project/components/lib/utils';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { StatusPill, SubmitWork } from '../../../components/portal/SubmitWork';
import { listPortalTasks } from '../../../lib/portal.functions';
import { dateLabel, todayIso } from '../../../lib/util';

const q = queryOptions({ queryKey: ['portal', 'tasks'], queryFn: () => listPortalTasks({ data: { kind: 'Task' } }) });
type Task = Awaited<ReturnType<typeof listPortalTasks>>[number];

export const Route = createFileRoute('/_app/portal/tasks')({
  head: () => ({ meta: [{ title: 'My Tasks | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(q),
  component: Tasks,
});

function Tasks() {
  const { data } = useSuspenseQuery(q);
  const [open, setOpen] = useState<Task | null>(null);
  const today = todayIso();
  return (
    <div className="mx-auto max-w-6xl">
      <PortalTitle eyebrow="Coursework" icon={ClipboardList} title="My Tasks" />
      {data.length === 0 ? <Card><Empty text="No tasks have been set for you yet." /></Card> : (
        <div className="space-y-2.5">
          {data.map(t => (
            <button key={t.id} onClick={() => setOpen(t)} className="flex w-full items-start justify-between gap-3 rounded-xl border bg-card p-4 text-left shadow-sm transition hover:border-primary/50">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-semibold">{t.title}{t.submission && <StatusPill status={t.submission.status} />}</div>
                <div className="text-xs text-primary">{[t.groupName || t.subject, t.by && `By ${t.by}`].filter(Boolean).join(' · ')}</div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {t.submission?.status === 'Graded' && <span className="rounded-full bg-tile-green px-2 py-0.5 text-xs font-bold text-white">{t.submission.grade || 'Score'} ({t.submission.score}/{t.maxScore})</span>}
                <span className="rounded-full border px-2 py-0.5 text-[11px] font-semibold">Max {t.maxScore}</span>
                {t.dueDate && <span className={cn('flex items-center gap-1 text-[11px]', t.dueDate < today ? 'text-destructive' : 'text-muted-foreground')}><Clock className="h-3 w-3" />{dateLabel(t.dueDate)}</span>}
              </div>
            </button>
          ))}
        </div>
      )}
      <Dialog open={!!open} onOpenChange={o => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {open && <>
            <DialogHeader><DialogTitle>{open.title}</DialogTitle></DialogHeader>
            {open.description && <p className="whitespace-pre-line text-sm text-muted-foreground">{open.description}</p>}
            {open.attachment && <a href={open.attachment} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm text-primary underline"><Paperclip className="h-3.5 w-3.5" />Task attachment</a>}
            {open.submission?.feedback && <div className="rounded-lg bg-muted p-3 text-sm"><b>Feedback:</b> {open.submission.feedback}</div>}
            {open.submission && (open.submission.status === 'Graded' || open.submission.status === 'Accepted')
              ? <p className="text-sm">Your work has been {open.submission.status.toLowerCase()}.</p>
              : open.open ? <SubmitWork assignmentId={open.id} existing={open.submission} onDone={() => setOpen(null)} />
              : <p className="text-sm text-muted-foreground">Submissions are closed.</p>}
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
