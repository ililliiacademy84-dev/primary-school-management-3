import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { FolderKanban, RefreshCw } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { StatusPill, SubmitWork } from '../../../components/portal/SubmitWork';
import { listPortalTasks } from '../../../lib/portal.functions';
import { dateLabel } from '../../../lib/util';

const q = queryOptions({ queryKey: ['portal', 'projects'], queryFn: () => listPortalTasks({ data: { kind: 'Project' } }) });

export const Route = createFileRoute('/_app/portal/project')({
  head: () => ({ meta: [{ title: 'Project | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(q),
  component: Project,
});

function Project() {
  const { data } = useSuspenseQuery(q);
  const qc = useQueryClient();
  return (
    <div className="mx-auto max-w-5xl">
      <PortalTitle eyebrow="Student project" icon={FolderKanban} title="Project" sub="Submit your project once your teacher opens the portal.">
        <Button variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ['portal', 'projects'] })}><RefreshCw className="mr-1.5 h-4 w-4" />Refresh</Button>
      </PortalTitle>
      {data.length === 0 && <Card><Empty text="No project has been set yet." /></Card>}
      <div className="space-y-5">
        {data.map(p => (
          <div key={p.id} className="space-y-3">
            <Card className="flex items-center justify-between">
              <div><div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Deadline</div><div className="font-semibold">{dateLabel(p.dueDate)}</div><div className="text-sm text-muted-foreground">{p.title}</div></div>
              <div className="flex flex-col items-end gap-1">
                <span className={p.open ? 'rounded-full bg-tile-green px-2.5 py-0.5 text-xs font-semibold text-white' : 'rounded-full bg-tile-gray px-2.5 py-0.5 text-xs font-semibold text-white'}>{p.open ? 'Open' : 'Closed'}</span>
                {p.submission && <StatusPill status={p.submission.status} />}
              </div>
            </Card>
            <Card className="p-0">
              <div className="border-b px-5 py-4 font-semibold">Submit project</div>
              <div className="p-5">
                {p.description && <p className="mb-4 whitespace-pre-line text-sm text-muted-foreground">{p.description}</p>}
                {p.submission?.feedback && <div className="mb-4 rounded-lg bg-muted p-3 text-sm"><b>Feedback:</b> {p.submission.feedback}{p.submission.score != null && ` · ${p.submission.score}/${p.maxScore}`}</div>}
                {p.submission && (p.submission.status === 'Graded' || p.submission.status === 'Accepted')
                  ? <p className="text-sm">Your project has been {p.submission.status.toLowerCase()}.</p>
                  : p.open ? <SubmitWork assignmentId={p.id} existing={p.submission} project />
                  : <p className="text-sm text-muted-foreground">The project portal is closed.</p>}
              </div>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
