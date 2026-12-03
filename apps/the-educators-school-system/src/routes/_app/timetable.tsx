import { createFileRoute } from '@tanstack/react-router';
import { CalendarClock } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';
import { useRole } from '../../lib/useRole';
import { WeeklyTimetable } from '../../components/timetable/WeeklyTimetable';

export const Route = createFileRoute('/_app/timetable')({
  head: () => ({ meta: [{ title: 'Timetables | The Educators' }] }),
  component: Timetable,
});

const KINDS = ['Class', 'Exam', 'Test'] as const;
const filters = Object.fromEntries(KINDS.map(k => [k, (r: Record<string, unknown>) => (r.kind ?? 'Class') === k]));

function Timetable() {
  const { is } = useRole();
  const canEdit = is('Super Admin', 'School Director');
  return (
    <div className="space-y-4">
      <PageHeader title="Timetable Management" icon={CalendarClock} />
      <Tabs defaultValue="Weekly">
        <TabsList className="mb-4 flex h-auto flex-wrap"><TabsTrigger value="Weekly">Weekly view</TabsTrigger><TabsTrigger value="Class">Class timetable (list)</TabsTrigger><TabsTrigger value="Exam">Exam timetable</TabsTrigger><TabsTrigger value="Test">Test timetable & schedules</TabsTrigger></TabsList>
        <TabsContent value="Weekly"><WeeklyTimetable /></TabsContent>
        {KINDS.map(k => (
          <TabsContent key={k} value={k}>
            <ModuleManager module="timetable" canEdit={canEdit} filter={filters[k]} defaults={{ kind: k }} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
