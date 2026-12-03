import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Award, Printer } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { useChild } from '../../../components/ParentShell';
import { listMyCertificates } from '../../../lib/portal.functions';
import { dateLabel } from '../../../lib/util';

export const Route = createFileRoute('/_app/parent/certificates')({
  head: () => ({ meta: [{ title: 'Certificates | Parent Portal' }] }),
  component: () => {
    const { childId } = useChild();
    const { data } = useQuery({ queryKey: ['portal', 'certificates', childId], queryFn: () => listMyCertificates({ data: { childId: childId! } }) });
    if (!data) return <Skeleton className="h-64" />;
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="no-print"><PortalTitle eyebrow="Achievements" icon={Award} title="Certificates"><Button variant="outline" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button></PortalTitle></div>
        {data.certificates.length === 0 ? <Card><Empty text="No certificates issued yet." /></Card> : data.certificates.map(c => (
          <div key={c.id} className="rounded-xl border-[10px] border-double border-primary bg-white p-10 text-center text-black">
            <div className="text-sm uppercase tracking-[0.3em]">{data.school}</div><h2 className="mt-4 font-serif text-4xl font-bold">{c.heading}</h2>
            <p className="mt-4 text-sm">This is to certify that</p><p className="mt-2 font-serif text-3xl italic">{data.student}</p>
            {c.body && <p className="mx-auto mt-4 max-w-xl text-sm">{c.body}</p>}{c.notes && <p className="mt-2 text-sm">{c.notes}</p>}
            <div className="mt-8 text-xs">Issued {dateLabel(c.issuedOn)}</div>
          </div>
        ))}
      </div>
    );
  },
});
