import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty } from '../../../components/kit';
import { getVoucher, type InvoiceView } from '../../../lib/fees.functions';
import { meQuery, structureQuery } from '../../../lib/queries';
import { dateLabel, money, monthLabel } from '../../../lib/util';

export const Route = createFileRoute('/_app/print/voucher')({
  validateSearch: z.object({ invoice: z.string().optional(), family: z.string().optional() }),
  head: () => ({ meta: [{ title: 'Fee voucher | The Educators' }] }),
  component: Voucher,
});

function Voucher() {
  const search = Route.useSearch();
  const router = useRouter();
  const { data, isLoading } = useQuery({ queryKey: ['feeInvoices', 'voucher', search], queryFn: () => getVoucher({ data: { invoiceId: search.invoice, family: search.family } }) });
  return (
    <div className="space-y-4">
      <div className="no-print flex gap-2">
        <Button variant="outline" onClick={() => router.history.back()}><ArrowLeft className="mr-1.5 h-4 w-4" />Back</Button>
        <Button onClick={() => window.print()} disabled={!data?.length}><Printer className="mr-1.5 h-4 w-4" />Print voucher</Button>
      </div>
      {isLoading ? <Skeleton className="h-96" /> : !data?.length ? <Empty text="No unpaid fees found for this voucher." /> : (
        <div className="grid gap-3 bg-white text-black md:grid-cols-3 print:grid-cols-3">
          {['Bank Copy', 'School Copy', 'Parent Copy'].map(c => <Copy key={c} copy={c} items={data} family={search.family} />)}
        </div>
      )}
    </div>
  );
}

function Copy({ copy, items, family }: { copy: string; items: InvoiceView[]; family?: string }) {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  const first = items[0];
  const total = items.reduce((a, i) => a + i.balance, 0);
  const due = items.map(i => i.dueDate).filter(Boolean).sort()[0];
  const label = (id: string) => st.sections.find(s => s.id === id)?.label ?? '';
  return (
    <div className="rounded-md border-2 border-dashed border-gray-400 p-4 text-xs">
      <div className="border-b pb-2 text-center">
        <div className="text-base font-bold uppercase text-primary">{me.schoolName}</div>
        <div className="mt-1 inline-block rounded bg-gray-800 px-2 py-0.5 text-[10px] font-semibold text-white">{copy}</div>
      </div>
      <div className="my-2 space-y-0.5">
        {family ? <><Row k="Family" v={family} /><Row k="Guardian" v={first.guardianName} /></> : <>
          <Row k="Invoice" v={`INV-${String(first.number).padStart(4, '0')}`} /><Row k="Student" v={first.studentName} />
          <Row k="Adm. no" v={String(first.admissionNumber)} /><Row k="Class" v={label(first.sectionId)} /><Row k="Guardian" v={first.guardianName} /></>}
        <Row k="Due date" v={dateLabel(due)} />
      </div>
      <table className="w-full border text-left">
        <thead className="bg-gray-100"><tr><th className="p-1">Description</th><th className="p-1 text-right">Amount</th></tr></thead>
        <tbody>
          {items.map(i => (
            <tr key={i.id} className="border-t"><td className="p-1">{family ? `${i.studentName} – ` : ''}{monthLabel(i.month)} {i.types && <span className="text-gray-500">({i.types})</span>}{i.discount > 0 && <div className="text-gray-500">Discount −{i.discount}</div>}{i.lateFee > 0 && <div className="text-gray-500">Late fee +{i.lateFee}</div>}{i.paid > 0 && <div className="text-gray-500">Paid −{i.paid}</div>}</td><td className="p-1 text-right">{i.balance.toLocaleString()}</td></tr>
          ))}
          <tr className="border-t font-bold"><td className="p-1">Total payable</td><td className="p-1 text-right">{money(total)}</td></tr>
        </tbody>
      </table>
      <div className="mt-6 flex justify-between text-[10px] text-gray-600"><span>Cashier signature ______</span><span>Stamp</span></div>
    </div>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><span className="text-gray-500">{k}</span><span className="font-medium">{v}</span></div>;
