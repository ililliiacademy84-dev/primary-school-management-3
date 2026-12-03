import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Megaphone } from 'lucide-react';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { useChild } from '../../../components/ParentShell';
import { listPortalAnnouncements } from '../../../lib/portal.functions';
import { dateLabel } from '../../../lib/util';

export const Route = createFileRoute('/_app/parent/announcements')({
  head: () => ({ meta: [{ title: 'Announcements | Parent Portal' }] }),
  component: () => {
    const { childId } = useChild();
    const { data } = useQuery({ queryKey: ['portal', 'notices', childId], queryFn: () => listPortalAnnouncements({ data: { childId: childId! } }) });
    return (
      <div className="mx-auto max-w-4xl">
        <PortalTitle eyebrow="School" icon={Megaphone} title="Announcements" />
        {!data ? <Skeleton className="h-64" /> : data.length === 0 ? <Card><Empty text="No announcements." /></Card> : <div className="space-y-3">{data.map(n => (
          <Card key={n.id}><h3 className="font-semibold">{n.title}</h3>{n.body && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{n.body}</p>}<div className="mt-2 text-xs text-muted-foreground">Posted {dateLabel(n.postedAt)}</div></Card>
        ))}</div>}
      </div>
    );
  },
});
