import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Award, Printer } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Empty } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { listMyCertificates } from '../../../lib/portal.functions';
import { dateLabel } from '../../../lib/util';

const q = queryOptions({ queryKey: ['portal', 'certificates'], queryFn: () => listMyCertificates({ data: {} }) });

export const Route = createFileRoute('/_app/portal/certificates')({
  head: () => ({ meta: [{ title: 'Certificate | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(q),
  component: Certificates,
});

function Certificates() {
  const { data } = useSuspenseQuery(q);
  const [sel, setSel] = useState(data.certificates[0]?.id ?? null);
  const c = data.certificates.find(x => x.id === sel);
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="no-print"><PortalTitle eyebrow="Achievements" icon={Award} title="Certificates" sub="Certificates the school has issued to you. Open one to view or print it." /></div>
      {data.certificates.length === 0 ? <Card><Empty text="No certificates issued yet." /></Card> : (
        <>
          <div className="no-print flex flex-wrap gap-2">
            {data.certificates.map(x => <Button key={x.id} variant={x.id === sel ? 'default' : 'outline'} onClick={() => setSel(x.id)}>{x.title}</Button>)}
            <Button variant="outline" className="ms-auto" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
          </div>
          {c && (
            <div className="rounded-xl border-[10px] border-double border-primary bg-white p-10 text-center text-black shadow-lg">
              <div className="text-sm uppercase tracking-[0.3em]">{data.school}</div>
              <h2 className="mt-4 font-serif text-4xl font-bold">{c.heading}</h2>
              <p className="mt-4 text-sm">This is to certify that</p>
              <p className="mt-2 font-serif text-3xl italic">{data.student}</p>
              {c.body && <p className="mx-auto mt-4 max-w-xl text-sm">{c.body}</p>}
              {c.notes && <p className="mx-auto mt-2 max-w-xl text-sm">{c.notes}</p>}
              <div className="mt-10 flex justify-between text-xs"><div className="border-t border-black px-6 pt-1">Date: {dateLabel(c.issuedOn)}</div><div className="border-t border-black px-6 pt-1">Head Teacher</div></div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
