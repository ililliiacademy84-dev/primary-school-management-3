import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck } from 'lucide-react';
import { Skeleton } from '@project/components/ui/skeleton';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { useChild } from '../../../components/ParentShell';
import { MonthCalendar } from '../../../components/portal/MonthCalendar';
import { getPortalAttendance } from '../../../lib/portal.functions';

export const Route = createFileRoute('/_app/parent/attendance')({
  head: () => ({ meta: [{ title: 'Attendance | Parent Portal' }] }),
  component: () => {
    const { childId, child } = useChild();
    const { data } = useQuery({ queryKey: ['portal', 'attendance', childId], queryFn: () => getPortalAttendance({ data: { childId: childId! } }) });
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <PortalTitle eyebrow="Attendance" icon={CalendarCheck} title={child?.name ?? ''} sub="Daily attendance as recorded by the school." />
        {!data ? <Skeleton className="h-96" /> : <>
          <div className="grid gap-3 sm:grid-cols-5">
            {[['Present', data.present], ['Late', data.late], ['Absent', data.absent], ['Leave', data.leave], ['Rate', `${data.rate}%`]].map(([l, v]) => <Card key={l as string}><div className="text-xs text-muted-foreground">{l}</div><div className="text-2xl font-bold">{v}</div></Card>)}
          </div>
          <MonthCalendar days={data.days} />
        </>}
      </div>
    );
  },
});
