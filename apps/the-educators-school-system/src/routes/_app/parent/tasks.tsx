import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { useChild } from '../../../components/ParentShell';
import { StatusPill } from '../../../components/portal/SubmitWork';
import { listPortalTasks } from '../../../lib/portal.functions';
import { dateLabel } from '../../../lib/util';

export const Route = createFileRoute('/_app/parent/tasks')({
  head: () => ({ meta: [{ title: 'Homework & Tasks | Parent Portal' }] }),
  component: () => {
    const { childId, child } = useChild();
    const tasks = useQuery({ queryKey: ['portal', 'tasks', childId], queryFn: () => listPortalTasks({ data: { kind: 'Task', childId: childId! } }) });
    const projects = useQuery({ queryKey: ['portal', 'projects', childId], queryFn: () => listPortalTasks({ data: { kind: 'Project', childId: childId! } }) });
    if (!tasks.data || !projects.data) return <Skeleton className="h-96" />;
    const all = [...projects.data, ...tasks.data];
    return (
      <div className="mx-auto max-w-5xl">
        <PortalTitle eyebrow="Coursework" icon={ClipboardList} title={`${child?.name ?? ''} — Homework & Tasks`} sub="What has been set, whether it was handed in, and the teacher's feedback." />
        {all.length === 0 ? <Card><Empty text="Nothing set yet." /></Card> : <div className="space-y-2.5">{all.map(t => (
          <Card key={t.id} className="flex items-start justify-between gap-3">
            <div><div className="flex flex-wrap items-center gap-2 font-semibold">{t.title}{t.submission ? <StatusPill status={t.submission.status} /> : <span className="rounded-full bg-tile-red px-2 py-0.5 text-[11px] font-semibold text-white">Not submitted</span>}</div>
              <div className="text-xs text-muted-foreground">{t.subject} · Due {dateLabel(t.dueDate)}</div>
              {t.submission?.feedback && <div className="mt-1 text-sm">Feedback: {t.submission.feedback}</div>}</div>
            <div className="shrink-0 text-sm font-semibold">{t.submission?.score ?? '—'} / {t.maxScore}</div>
          </Card>
        ))}</div>}
      </div>
    );
  },
});
