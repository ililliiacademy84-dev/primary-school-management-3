import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Banknote, Layers, MoreVertical, Percent, Printer, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { DataTable } from '../../components/DataTable';
import { PageHeader, StatTile, StatusBadge } from '../../components/kit';
import { AdjustDialog, GenerateDialog, PaymentDialog } from '../../components/fees/FeeDialogs';
import { FeeTypesTab } from '../../components/fees/FeeTypesTab';
import { AdjustInvoiceDialog } from '../../components/fees/AdjustInvoiceDialog';
import { listDeletedInvoices, listInvoices, setInvoiceDeleted, type InvoiceView } from '../../lib/fees.functions';
import { structureQuery } from '../../lib/queries';
import { money, monthLabel, num, todayIso } from '../../lib/util';

export const Route = createFileRoute('/_app/fees')({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({ meta: [{ title: 'Accounting & Fees | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: Fees,
});

function Fees() {
  const [dialog, setDialog] = useState<'generate' | 'adjust' | null>(null);
  const [family, setFamily] = useState('');
  return (
    <div>
      <PageHeader title="Accounting" icon={Wallet}>
        <Button variant="outline" onClick={() => setDialog('adjust')}><Percent className="mr-1.5 h-4 w-4" />Fee increment / decrement</Button>
        <Button onClick={() => setDialog('generate')}><Layers className="mr-1.5 h-4 w-4" />Generate monthly fee</Button>
      </PageHeader>
      <Tabs defaultValue="invoices">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="invoices">Invoices & payments</TabsTrigger><TabsTrigger value="family">Family voucher</TabsTrigger><TabsTrigger value="types">Fee types</TabsTrigger><TabsTrigger value="deleted">Deleted fees</TabsTrigger></TabsList>
        <TabsContent value="invoices"><Invoices /></TabsContent>
        <TabsContent value="family">
          <div className="max-w-md space-y-3 rounded-lg border bg-card p-5">
            <p className="text-sm text-muted-foreground">Print one voucher for all unpaid fees of siblings who share a family code.</p>
            <div className="flex gap-2"><Input placeholder="FAM-120" value={family} onChange={e => setFamily(e.target.value)} />
              <Button disabled={!family.trim()} asChild={!!family.trim()}>{family.trim() ? <Link to="/print/voucher" search={{ family: family.trim() }}><Users className="mr-1.5 h-4 w-4" />Print</Link> : <span>Print</span>}</Button></div>
          </div>
        </TabsContent>
        <TabsContent value="types"><FeeTypesTab /></TabsContent>
        <TabsContent value="deleted"><DeletedFees /></TabsContent>
      </Tabs>
      {dialog === 'generate' && <GenerateDialog onClose={() => setDialog(null)} />}
      {dialog === 'adjust' && <AdjustDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

const FILTERS = ['All', 'Unpaid', 'Partial', 'Paid', 'Defaulters'] as const;

function Invoices() {
  const { data: st } = useSuspenseQuery(structureQuery);
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [cls, setCls] = useState('all');
  const [paying, setPaying] = useState<InvoiceView | null>(null);
  const [adjusting, setAdjusting] = useState<InvoiceView | null>(null);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['feeInvoices', month], queryFn: () => listInvoices({ data: { month: month || undefined } }) });
  const del = useMutation({
    mutationFn: (id: string) => setInvoiceDeleted({ data: { id, deleted: true } }),
    onSuccess: () => { toast.success('Invoice moved to Deleted fees'); return qc.invalidateQueries({ queryKey: ['feeInvoices'] }); }, onError: e => toast.error(e.message),
  });
  const secClass = useMemo(() => new Map(st.sections.map(s => [s.id, s.classId])), [st]);
  const secLabel = useMemo(() => new Map(st.sections.map(s => [s.id, s.label])), [st]);
  const today = todayIso();
  const rows = useMemo(() => (data ?? []).filter(i =>
    (cls === 'all' || secClass.get(i.sectionId) === cls) &&
    (filter === 'All' || (filter === 'Defaulters' ? i.balance > 0 && !!i.dueDate && i.dueDate.slice(0, 10) < today : i.status === filter))), [data, filter, cls, secClass, today]);
  const totals = rows.reduce((a, i) => ({ net: a.net + i.net, paid: a.paid + i.paid, bal: a.bal + i.balance }), { net: 0, paid: 0, bal: 0 });
  const columns = useMemo<ColumnDef<InvoiceView>[]>(() => [
    { accessorKey: 'number', header: 'Invoice', cell: c => `INV-${String(c.row.original.number).padStart(4, '0')}` },
    { accessorKey: 'studentName', header: 'Student', cell: c => <Link to="/students/$id" params={{ id: c.row.original.studentId }} className="hover:underline">{c.row.original.studentName}</Link> },
    { id: 'class', header: 'Class', accessorFn: r => secLabel.get(r.sectionId) ?? '' },
    { accessorKey: 'month', header: 'Month', cell: c => monthLabel(c.row.original.month) },
    { accessorKey: 'net', header: 'Amount', cell: c => num(c.row.original.net) },
    { accessorKey: 'paid', header: 'Paid', cell: c => num(c.row.original.paid) },
    { accessorKey: 'balance', header: 'Balance', cell: c => num(c.row.original.balance) },
    { accessorKey: 'status', header: 'Status', cell: c => <StatusBadge status={c.row.original.status} /> },
    { id: 'a', header: '', enableSorting: false, cell: ({ row: { original: i } }) => (
      <div className="flex justify-end gap-1">
        {i.balance > 0 && <Button size="sm" className="h-7 bg-tile-green px-2 text-white hover:bg-tile-green/90" onClick={() => setPaying(i)}><Banknote className="mr-1 h-3.5 w-3.5" />Pay</Button>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild><Link to="/print/voucher" search={{ invoice: i.id }}><Printer className="mr-2 h-4 w-4" />Student voucher</Link></DropdownMenuItem>
            {i.familyCode && <DropdownMenuItem asChild><Link to="/print/voucher" search={{ family: i.familyCode }}><Users className="mr-2 h-4 w-4" />Family voucher</Link></DropdownMenuItem>}
            <DropdownMenuItem onClick={() => setAdjusting(i)}>Discount & late fee</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => del.mutate(i.id)}>Delete invoice</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ) },
  ], [secLabel]);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile value={num(totals.net)} label="Expected" color="blue" icon={Layers} />
        <StatTile value={num(totals.paid)} label="Collected" color="green" icon={Banknote} />
        <StatTile value={num(totals.bal)} label="Balance" color="red" icon={Wallet} />
      </div>
      <div className="no-print flex flex-wrap gap-1.5">
        {FILTERS.map(f => <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>{f}</Button>)}
      </div>
      {isLoading ? <Skeleton className="h-80" /> : (
        <DataTable data={rows} columns={columns} searchPlaceholder="Search student or invoice…" emptyText="No invoices for this selection."
          toolbar={<>
            <Input type="month" className="w-44" value={month} onChange={e => setMonth(e.target.value)} />
            <Select value={cls} onValueChange={setCls}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All classes</SelectItem>{st.classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
            <Button variant="outline" className="ml-auto" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print balance sheet</Button>
          </>} />
      )}
      {paying && <PaymentDialog invoice={paying} onClose={() => setPaying(null)} />}
      <AdjustInvoiceDialog invoice={adjusting} onClose={() => setAdjusting(null)} />
    </div>
  );
}

function DeletedFees() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['feeInvoices', 'deleted'], queryFn: () => listDeletedInvoices() });
  const restore = useMutation({
    mutationFn: (id: string) => setInvoiceDeleted({ data: { id, deleted: false } }),
    onSuccess: () => { toast.success('Invoice restored'); return qc.invalidateQueries({ queryKey: ['feeInvoices'] }); }, onError: e => toast.error(e.message),
  });
  const columns = useMemo<ColumnDef<InvoiceView>[]>(() => [
    { accessorKey: 'number', header: 'Invoice', cell: c => `INV-${String(c.row.original.number).padStart(4, '0')}` },
    { accessorKey: 'studentName', header: 'Student' },
    { accessorKey: 'month', header: 'Month', cell: c => monthLabel(c.row.original.month) },
    { accessorKey: 'net', header: 'Amount', cell: c => money(c.row.original.net) },
    { id: 'a', header: '', cell: c => <Button size="sm" variant="outline" disabled={restore.isPending} onClick={() => restore.mutate(c.row.original.id)}>Restore</Button> },
  ], [restore.isPending]);
  return isLoading ? <Skeleton className="h-60" /> : <DataTable data={data} columns={columns} emptyText="No deleted invoices." />;
}
