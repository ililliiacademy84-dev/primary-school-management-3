import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Wallet } from 'lucide-react';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty, StatusBadge } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { useChild } from '../../../components/ParentShell';
import { getChildFees } from '../../../lib/parent.functions';
import { dateLabel, money, monthLabel } from '../../../lib/util';

export const Route = createFileRoute('/_app/parent/fees')({
  head: () => ({ meta: [{ title: 'Fees | Parent Portal' }] }),
  component: () => {
    const { childId, child } = useChild();
    const { data } = useQuery({ queryKey: ['parent', 'fees', childId], queryFn: () => getChildFees({ data: { childId: childId! } }) });
    if (!data) return <Skeleton className="h-96" />;
    const bal = data.reduce((s, i) => s + i.balance, 0);
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <PortalTitle eyebrow="Fees" icon={Wallet} title={`${child?.name ?? ''} — Fees & Payments`} sub="Pay at the school office, bank or mobile money; payments appear here once recorded." />
        <Card className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Outstanding balance</span><span className={bal > 0 ? 'text-2xl font-bold text-destructive' : 'text-2xl font-bold'}>{money(bal)}</span></Card>
        {data.length === 0 ? <Card><Empty text="No invoices yet." /></Card> : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-primary text-primary-foreground"><tr>{['Invoice', 'Month', 'Due', 'Amount', 'Paid', 'Balance', 'Status'].map(h => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
              <tbody>{data.map(i => (
                <tr key={i.id} className="border-t"><td className="px-3 py-2">INV-{String(i.number).padStart(4, '0')}</td><td className="px-3 py-2">{monthLabel(i.month)}</td><td className="px-3 py-2">{dateLabel(i.due)}</td><td className="px-3 py-2">{money(i.total)}</td><td className="px-3 py-2">{money(i.paid)}</td><td className="px-3 py-2">{money(i.balance)}</td><td className="px-3 py-2"><StatusBadge status={i.status} /></td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    );
  },
});
