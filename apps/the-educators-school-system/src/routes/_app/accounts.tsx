import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bus, Calculator, Loader2, Printer, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Checkbox } from '@project/components/ui/checkbox';
import { Skeleton } from '@project/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader, Panel, SimpleRows } from '../../components/kit';
import { ModuleManager, lookupsQuery } from '../../components/ModuleManager';
import { bulkPay, createCustomFee, familySummary, generateTransportFees, payFromWallet } from '../../lib/ops.functions';
import { listFeeTypes, listInvoices } from '../../lib/fees.functions';
import { money, monthLabel, todayIso } from '../../lib/util';

export const Route = createFileRoute('/_app/accounts')({
  head: () => ({ meta: [{ title: 'Accounts | The Educators' }] }),
  component: Accounts,
});

const invalidateFees = (qc: ReturnType<typeof useQueryClient>) => ['feeInvoices', 'invoices', 'families', 'dashboard', 'module'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));

function Families() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['families'], queryFn: () => familySummary() });
  const pay = useMutation({
    mutationFn: (family: string) => payFromWallet({ data: { family } }),
    onSuccess: r => { invalidateFees(qc); toast.success(r.used ? `${money(r.used)} paid from wallet` : 'Nothing to pay'); },
    onError: e => toast.error(e.message),
  });
  if (isLoading) return <Skeleton className="h-64" />;
  const rows = (data ?? []).filter(f => `${f.family} ${f.names} ${f.guardian}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <Input placeholder="Search family code, child or guardian…" value={q} onChange={e => setQ(e.target.value)} className="sm:w-80" />
      <SimpleRows head={['Family', 'Children', 'Guardian', 'Total fees', 'Paid', 'Balance', 'Wallet credit', '']} empty="No families yet — give students a family code."
        rows={rows.map(f => [
          <b key="f">{f.family}</b>, <span key="n" className="block max-w-56 truncate">{f.kids} · {f.names}</span>, f.guardian, money(f.net), money(f.paid),
          <span key="b" className={f.balance ? 'font-semibold text-destructive' : ''}>{money(f.balance)}</span>, money(f.credit),
          <div key="a" className="flex gap-1">
            <Button asChild size="sm" variant="ghost" className="h-7"><Link to="/print/voucher" search={{ family: f.family }}><Printer className="h-3.5 w-3.5" /></Link></Button>
            {f.credit > 0 && f.balance > 0 && <Button size="sm" variant="outline" className="h-7" disabled={pay.isPending} onClick={() => pay.mutate(f.family)}>Use wallet</Button>}
          </div>,
        ])} />
    </div>
  );
}

function BulkPayment() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['invoices', 'all'], queryFn: () => listInvoices({ data: {} }) });
  const [sel, setSel] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [method, setMethod] = useState<'Cash' | 'Bank' | 'Mobile Money'>('Cash');
  const unpaid = useMemo(() => data.filter(i => i.balance > 0 && `${i.studentName} ${i.familyCode} ${i.number}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const total = data.filter(i => sel.includes(i.id)).reduce((a, i) => a + i.balance, 0);
  const pay = useMutation({
    mutationFn: () => bulkPay({ data: { invoiceIds: sel.slice(0, 100), method, reference: '' } }),
    onSuccess: r => { invalidateFees(qc); setSel([]); toast.success(`${r.paid} invoices paid (${money(r.total)})`); },
    onError: e => toast.error(e.message),
  });
  if (isLoading) return <Skeleton className="h-64" />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Search student, family or invoice…" value={q} onChange={e => setQ(e.target.value)} className="sm:w-72" />
        <Select value={method} onValueChange={v => setMethod(v as typeof method)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{['Cash', 'Bank', 'Mobile Money'].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
        <Button className="ms-auto" disabled={!sel.length || pay.isPending} onClick={() => pay.mutate()}>{pay.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Pay {sel.length} selected · {money(total)}</Button>
      </div>
      <SimpleRows head={['', 'Invoice', 'Student', 'Family', 'Month', 'Balance']} empty="No unpaid invoices."
        rows={unpaid.slice(0, 300).map(i => [
          <Checkbox key="c" checked={sel.includes(i.id)} onCheckedChange={c => setSel(s => (c ? [...s, i.id] : s.filter(x => x !== i.id)))} />,
          `INV-${String(i.number).padStart(4, '0')}`, i.studentName, i.familyCode || '—', monthLabel(i.month), money(i.balance),
        ])} />
    </div>
  );
}

function CustomFee() {
  const qc = useQueryClient();
  const { data: lk } = useQuery(lookupsQuery);
  const { data: types = [] } = useQuery({ queryKey: ['feeTypes'], queryFn: () => listFeeTypes() });
  const [f, setF] = useState({ studentId: '', amount: '', month: todayIso().slice(0, 7), typeId: '' });
  const save = useMutation({
    mutationFn: () => createCustomFee({ data: { studentId: f.studentId, amount: Number(f.amount), month: f.month, feeTypeIds: f.typeId ? [f.typeId] : [] } }),
    onSuccess: () => { invalidateFees(qc); setF(p => ({ ...p, studentId: '', amount: '' })); toast.success('Custom fee created'); },
    onError: e => toast.error(e.message),
  });
  const valid = f.studentId && Number(f.amount) > 0;
  return (
    <Panel title="Generate custom fee" className="max-w-xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2"><Label>Student</Label>
          <Select value={f.studentId || undefined} onValueChange={v => setF({ ...f, studentId: v })}><SelectTrigger><SelectValue placeholder="Choose student" /></SelectTrigger>
            <SelectContent className="max-h-72">{lk?.students.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Fee head</Label>
          <Select value={f.typeId || undefined} onValueChange={v => setF({ ...f, typeId: v, amount: f.amount || String(types.find(t => t.id === v)?.amount ?? '') })}><SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
            <SelectContent>{types.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Amount (KES)</Label><Input type="number" min={1} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Month</Label><Input type="month" value={f.month} onChange={e => setF({ ...f, month: e.target.value })} /></div>
      </div>
      <Button className="mt-4" disabled={!valid || save.isPending} onClick={() => save.mutate()}>Create invoice</Button>
    </Panel>
  );
}

function TransportFee() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const gen = useMutation({
    mutationFn: () => generateTransportFees({ data: { month } }),
    onSuccess: r => { invalidateFees(qc); toast.success(`${r.created} transport invoices created`); },
    onError: e => toast.error(e.message),
  });
  return (
    <Panel title="Generate transport fee" className="max-w-xl">
      <p className="mb-3 text-sm text-muted-foreground">Bills every active student assigned to a transport route at that route's monthly fee. Students already billed for transport that month are skipped.</p>
      <div className="flex gap-2"><Input type="month" value={month} onChange={e => setMonth(e.target.value)} className="w-44" />
        <Button onClick={() => gen.mutate()} disabled={gen.isPending}><Bus className="mr-1.5 h-4 w-4" />Generate</Button></div>
    </Panel>
  );
}

function Accounts() {
  return (
    <div className="space-y-4">
      <PageHeader title="Accounts — families, wallet & payments" icon={Calculator} />
      <Tabs defaultValue="families">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="families">Family fee calculator</TabsTrigger>
          <TabsTrigger value="wallet"><Wallet className="mr-1.5 h-3.5 w-3.5" />Family credit & wallet</TabsTrigger>
          <TabsTrigger value="bulk">Bulk fee payment</TabsTrigger>
          <TabsTrigger value="custom">Custom & transport fee</TabsTrigger>
        </TabsList>
        <TabsContent value="families"><Families /></TabsContent>
        <TabsContent value="wallet"><ModuleManager module="wallet" canEdit defaults={{ type: 'Credit', transactionDate: todayIso() }} /></TabsContent>
        <TabsContent value="bulk"><BulkPayment /></TabsContent>
        <TabsContent value="custom"><div className="grid gap-4 lg:grid-cols-2"><CustomFee /><TransportFee /></div></TabsContent>
      </Tabs>
    </div>
  );
}
