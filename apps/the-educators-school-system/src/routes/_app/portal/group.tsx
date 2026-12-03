import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { Avatar } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { getPortalGroup } from '../../../lib/portal.functions';

const q = queryOptions({ queryKey: ['portal', 'group'], queryFn: () => getPortalGroup() });

export const Route = createFileRoute('/_app/portal/group')({
  head: () => ({ meta: [{ title: 'My Group | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(q),
  component: () => {
    const { data: g } = useSuspenseQuery(q);
    return (
      <div className="mx-auto max-w-5xl">
        <PortalTitle eyebrow="Student assignment" icon={Users} title="My Group" sub="Your group classmates are listed here with their admission numbers." />
        {!g ? <div className="rounded-xl border-2 border-dashed bg-card/60 p-10 text-center text-sm text-muted-foreground">You are not assigned to a group yet</div> : (
          <>
            <Card className="mb-4">
              <h2 className="text-lg font-bold">{g.name}</h2>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {g.department && <span className="rounded-full border px-2.5 py-0.5">{g.department}</span>}
                {g.mentor && <span className="rounded-full bg-muted px-2.5 py-0.5">Mentor: {g.mentor}</span>}
                <span className="rounded-full bg-muted px-2.5 py-0.5">{g.members.length} members</span>
              </div>
              {g.description && <p className="mt-2 text-sm text-muted-foreground">{g.description}</p>}
            </Card>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.members.map(m => (
                <Card key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.name} photo={m.photo} className="h-11 w-11" />
                  <div><div className="font-semibold">{m.name}{m.me && <span className="ms-2 text-xs text-primary">(you)</span>}</div><div className="text-xs text-muted-foreground">Adm. #{m.admissionNumber}</div></div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    );
  },
});
