import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CalendarCheck, GraduationCap, Megaphone, NotebookPen, Users } from 'lucide-react';
import { Skeleton } from '@project/components/ui/skeleton';
import { Button } from '@project/components/ui/button';
import { getTeacherDashboard } from '../../lib/dashboard.functions';
import { structureQuery } from '../../lib/queries';
import { dateLabel } from '../../lib/util';
import { Empty, Panel, StatTile } from '../kit';

export function TeacherDashboard() {
  const { data } = useQuery({ queryKey: ['dashboard', 'teacher'], queryFn: () => getTeacherDashboard() });
  const { data: st } = useQuery(structureQuery);
  if (!data || !st) return <Skeleton className="h-96 w-full" />;
  const secLabel = (id: string) => st.sections.find(s => s.id === id)?.label ?? '';
  const subName = (id: string) => st.subjects.find(s => s.id === id)?.name ?? '';
  const mySections = data.sectionIds.map(secLabel).join(', ');
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{greet}, {data.name.split(' ')[0]}</h1>
          <p className="text-sm text-muted-foreground">{mySections ? `Class teacher · ${mySections}` : `${data.subjectIds.length} subjects assigned`}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm"><Link to="/attendance"><CalendarCheck className="mr-1.5 h-4 w-4" />Mark attendance</Link></Button>
          <Button asChild size="sm" variant="outline"><Link to="/exams"><GraduationCap className="mr-1.5 h-4 w-4" />Enter marks</Link></Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile value={data.studentCount} label="My students" color="green" icon={Users} to="/students" />
        <StatTile value={data.markedToday ? `${data.presentToday} / ${data.studentCount}` : 'Not marked'} label="Present today" color="blue" icon={CalendarCheck} to="/attendance" />
        <StatTile value={data.subjectIds.length} label="My subjects" color="orange" icon={BookOpen} to="/exams" />
        <StatTile value={data.notices.length} label="Active notices" color="red" icon={Megaphone} to="/notices" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Homework Diary — Today">
          {data.diary.length === 0 ? <Empty text="No diary entries for today yet." /> : (
            <ul className="divide-y text-sm">
              {data.diary.map(d => (
                <li key={d.id} className="py-2"><span className="font-medium">{subName(d.subjectId)}</span> <span className="text-muted-foreground">· {secLabel(d.sectionId)}</span><div>{d.task}</div></li>
              ))}
            </ul>
          )}
          <Button asChild variant="outline" className="mt-3 w-full"><Link to="/diary"><NotebookPen className="mr-1.5 h-4 w-4" />Add diary entry</Link></Button>
        </Panel>
        <Panel title="School Noticeboard">
          {data.notices.length === 0 ? <Empty text="No notices right now." /> : (
            <ul className="divide-y text-sm">
              {data.notices.map(n => (
                <li key={n.id} className="py-2"><div className="font-medium">{n.title}</div><div className="text-xs text-muted-foreground">{n.audience} · {dateLabel(n.postedAt)}</div></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
