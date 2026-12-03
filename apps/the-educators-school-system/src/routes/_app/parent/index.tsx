import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { CalendarCheck, GraduationCap, MessageSquare, Wallet } from 'lucide-react';
import { Avatar, StatTile, StatusBadge } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { childrenQuery, useChild } from '../../../components/ParentShell';
import { listPortalAnnouncements } from '../../../lib/portal.functions';
import { dateLabel, money } from '../../../lib/util';

export const Route = createFileRoute('/_app/parent/')({
  head: () => ({ meta: [{ title: 'Parent Dashboard | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(childrenQuery),
  component: ParentDashboard,
});

function ParentDashboard() {
  const { data: kids } = useSuspenseQuery(childrenQuery);
  const { childId, child } = useChild();
  const { data: notices = [] } = useQuery({ queryKey: ['portal', 'notices', childId], queryFn: () => listPortalAnnouncements({ data: { childId: childId ?? undefined } }), enabled: !!childId });
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PortalTitle title="Parent Dashboard" sub="Everything about your children's school life in one place." />
      {child && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile value={`${child.attendanceRate}%`} label="Attendance rate" color="green" icon={CalendarCheck} to="/parent/attendance" />
          <StatTile value={child.today ?? 'Not marked'} label="Today" color="blue" icon={CalendarCheck} />
          <StatTile value={money(child.balance)} label="Fee balance" color={child.balance > 0 ? 'red' : 'teal'} icon={Wallet} to="/parent/fees" />
          <StatTile value={child.className || '—'} label="Class" color="orange" icon={GraduationCap} to="/parent/grades" />
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">My children</h2>
          <div className="space-y-2">
            {kids.map(k => (
              <div key={k.id} className="flex items-center gap-3 rounded-lg border p-3">
                <Avatar name={k.name} photo={k.photo} className="h-10 w-10" />
                <div className="min-w-0 flex-1"><div className="font-semibold">{k.name}</div><div className="text-xs text-muted-foreground">Class {k.className} {k.sectionName} · Adm #{k.admissionNumber}</div></div>
                <StatusBadge status={k.status} />
              </div>
            ))}
          </div>
          <Link to="/parent/requests" className="mt-3 inline-flex items-center gap-1 text-sm text-primary"><MessageSquare className="h-4 w-4" />Message the school or request leave</Link>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Latest announcements</h2>
          {notices.length === 0 ? <p className="text-sm text-muted-foreground">No announcements.</p> : notices.slice(0, 5).map(n => (
            <div key={n.id} className="border-b py-2 last:border-0"><div className="text-sm font-medium">{n.title}</div><div className="text-xs text-muted-foreground">{dateLabel(n.postedAt)}</div></div>
          ))}
        </Card>
      </div>
    </div>
  );
}
