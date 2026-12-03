import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Megaphone } from 'lucide-react';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { listPortalAnnouncements } from '../../../lib/portal.functions';
import { dateLabel } from '../../../lib/util';

const q = queryOptions({ queryKey: ['portal', 'notices'], queryFn: () => listPortalAnnouncements({ data: {} }) });

export const Route = createFileRoute('/_app/portal/announcements')({
  head: () => ({ meta: [{ title: 'Announcements | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(q),
  component: () => {
    const { data } = useSuspenseQuery(q);
    return (
      <div className="mx-auto max-w-4xl">
        <PortalTitle eyebrow="School" icon={Megaphone} title="Announcements" sub="News for the whole school and for your class." />
        {data.length === 0 ? <Card><Empty text="No announcements right now." /></Card> : (
          <div className="space-y-3">
            {data.map(n => (
              <Card key={n.id}>
                <div className="flex items-start justify-between gap-3"><h3 className="font-semibold">{n.title}</h3><span className="shrink-0 rounded-full border px-2 py-0.5 text-[11px]">{n.audience === 'Class' ? 'My class' : 'Everyone'}</span></div>
                {n.body && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{n.body}</p>}
                <div className="mt-2 text-xs text-muted-foreground">Posted {dateLabel(n.postedAt)}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  },
});
