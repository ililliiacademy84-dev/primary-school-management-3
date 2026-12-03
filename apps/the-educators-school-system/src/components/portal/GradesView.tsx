import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CalendarCheck, ClipboardCheck, FileText, FolderKanban, GraduationCap, ListChecks, MessageSquare, Trophy } from 'lucide-react';
import { Card, PortalTitle } from '../StudentShell';
import { getPortalGrades } from '../../lib/portal.functions';
import { dateLabel } from '../../lib/util';

export const gradesQuery = (childId?: string) => queryOptions({ queryKey: ['portal', 'grades', childId ?? 'me'], queryFn: () => getPortalGrades({ data: { childId } }) });
const ICONS = { project: FolderKanban, final: FileText, mid: FileText, attendance: CalendarCheck, tasks: ListChecks } as const;


const Bar = ({ ratio }: { ratio: number }) => <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-foreground" style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div>;

export function GradesView({ childId, title = 'My Grade' }: { childId?: string; title?: string }) {
  const { data: g } = useSuspenseQuery(gradesQuery(childId));
  const avg = g.quizResults.length ? g.quizResults.reduce((s, r) => s + (r.max ? r.score / r.max : 0), 0) / g.quizResults.length : 0;
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PortalTitle title={title} sub="Your results across projects, exams, attendance and tasks." />
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Overall grade</div>
            <div className="text-4xl font-bold">{g.overall.toFixed(1)}<span className="text-lg font-normal text-muted-foreground"> / 100</span></div>
            <div className="text-xs text-muted-foreground">{g.parts.map(p => `${p.label} ${p.weight}`).join(' · ')}</div>
          </div>
          <div className="rounded-xl bg-foreground p-3 text-background"><GraduationCap className="h-6 w-6" /></div>
        </div>
        <Bar ratio={g.overall / 100} />
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {g.parts.map(p => { const I = ICONS[p.key as keyof typeof ICONS]; return (
          <Card key={p.key} className="p-5">
            <div className="flex justify-between"><div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{p.label}</div><div className="rounded-lg bg-muted p-1.5"><I className="h-4 w-4" /></div></div>
            <div className="mt-1 text-2xl font-bold">{p.score.toFixed(1)}<span className="text-sm font-normal text-muted-foreground"> / {p.weight}</span></div>
            <Bar ratio={p.ratio} /><div className="mt-1 text-xs text-muted-foreground">{Math.round(p.ratio * 1000) / 10}%</div>
          </Card>
        ); })}
        <Card className="p-5">
          <div className="flex justify-between"><div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Online exam average</div><div className="rounded-lg bg-muted p-1.5"><Trophy className="h-4 w-4" /></div></div>
          <div className="mt-1 text-2xl font-bold">{Math.round(avg * 100)}%</div><Bar ratio={avg} />
        </Card>
        <Card className="p-5">
          <div className="flex justify-between"><div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Task progress</div><div className="rounded-lg bg-muted p-1.5"><ClipboardCheck className="h-4 w-4" /></div></div>
          <div className="mt-1 text-2xl font-bold">{g.taskProgress.submitted} / {g.taskProgress.total}</div><div className="text-xs text-muted-foreground">{g.taskProgress.submitted} submitted</div>
        </Card>
      </div>
      <Card className="p-0">
        <div className="border-b px-5 py-4 font-semibold">Task grade breakdown</div>
        {g.breakdown.length === 0 && <p className="p-5 text-sm text-muted-foreground">Nothing graded yet.</p>}
        {g.breakdown.map(b => (
          <div key={b.id} className="flex items-center justify-between gap-3 border-b px-5 py-3 last:border-0">
            <div><div className="font-semibold">{b.title}</div>{b.feedback && <div className="flex items-center gap-1 text-sm text-muted-foreground"><MessageSquare className="h-3.5 w-3.5" />{b.feedback}</div>}<div className="text-xs text-muted-foreground">Score: {b.score ?? '—'} / {b.max}{b.dueDate && ` · Due ${dateLabel(b.dueDate)}`}</div></div>
            <span className="shrink-0 rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background">{b.grade || b.status}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
