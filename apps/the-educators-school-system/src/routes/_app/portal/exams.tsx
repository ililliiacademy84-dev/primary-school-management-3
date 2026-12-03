import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, ListChecks } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { listPortalExams } from '../../../lib/portal.functions';

export const portalExamsQuery = queryOptions({ queryKey: ['portal', 'exams'], queryFn: () => listPortalExams() });

export const Route = createFileRoute('/_app/portal/exams')({
  head: () => ({ meta: [{ title: 'Exams | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(portalExamsQuery),
  component: () => {
    const { data } = useSuspenseQuery(portalExamsQuery);
    return (
      <div className="mx-auto max-w-6xl">
        <PortalTitle title="Exams" sub="Online exams and quizzes for your class. Each can be taken once; completed exams stay listed here." />
        {data.length === 0 ? <Card><Empty text="No online exams right now." /></Card> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.map(e => (
              <Card key={e.id} className="p-5">
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">{e.kind}</span>
                  {e.attempt && <span className="flex items-center gap-1 rounded-full bg-tile-green px-2.5 py-0.5 text-[11px] font-semibold text-white"><CheckCircle2 className="h-3 w-3" />Submitted</span>}
                </div>
                <h3 className="mt-2 text-lg font-bold">{e.title}</h3>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{e.minutes} min</span><span className="flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{e.questions} questions</span><span>{e.points} pts</span></div>
                <div className="mt-4">
                  {e.attempt ? <Button variant="outline" disabled className="w-full">Completed · {e.attempt.score}/{e.attempt.max}</Button>
                    : e.open ? <Button asChild className="w-full"><Link to="/portal/exam/$id" params={{ id: e.id }}>Start exam</Link></Button>
                    : <Button variant="outline" disabled className="w-full">Closed</Button>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  },
});
