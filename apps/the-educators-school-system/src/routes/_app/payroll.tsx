import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, HandCoins, Loader2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader, SimpleRows, StatTile } from '../../components/kit';
import { ModuleManager, moduleQuery } from '../../components/ModuleManager';
import { generateSalaries, paySalary } from '../../lib/ops.functions';
import type { Row } from '../../lib/modules';
import { money, monthLabel, todayIso } from '../../lib/util';
import { useRole } from '../../lib/useRole';
import { exportCsv } from '../../lib/export';

export const Route = createFileRoute('/_app/payroll')({
  head: () => ({ meta: [{ title: 'Salaries & Loans | The Educators' }] }),
  component: Payroll,
});

const net = (r: Row) => Number(r.basic ?? 0) + Number(r.allowances ?? 0) - Number(r.deductions ?? 0) - Number(r.loanDeduction ?? 0);

function PayButton({ row }: { row: Row }) {
  const qc = useQueryClient();
  const pay = useMutation({
    mutationFn: () => paySalary({ data: { id: row.id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['module', 'salaries'] }); qc.invalidateQueries({ queryKey: ['module', 'loans'] }); toast.success('Marked paid'); },
    onError: e => toast.error(e.message),
  });
  if (row.status === 'Paid') return <span className="text-xs text-muted-foreground">Net {money(net(row))}</span>;
  return <Button size="sm" variant="outline" className="h-7" disabled={pay.isPending} onClick={() => pay.mutate()}>Pay {money(net(row))}</Button>;
}

function Generate() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const gen = useMutation({
    mutationFn: () => generateSalaries({ data: { month } }),
    onSuccess: r => { qc.invalidateQueries({ queryKey: ['module', 'salaries'] }); toast.success(`${r.created} salary slips created`); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="flex items-center gap-2">
      <Input type="month" value={month} onChange={e => setMonth(e.target.value)} className="w-40" />
      <Button variant="secondary" onClick={() => gen.mutate()} disabled={gen.isPending}>{gen.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Wand2 className="mr-1.5 h-4 w-4" />}Generate salary</Button>
    </div>
  );
}

function SalaryReport() {
  const { data: sal = [] } = useQuery(moduleQuery('salaries'));
  const { data: loans = [] } = useQuery(moduleQuery('loans'));
  const byMonth = useMemo(() => {
    const m = new Map<string, { total: number; paid: number; n: number }>();
    for (const s of sal) {
      const k = String(s.salaryMonth ?? '').slice(0, 7) || '—';
      const v = m.get(k) ?? { total: 0, paid: 0, n: 0 };
      v.total += net(s); v.n += 1; if (s.status === 'Paid') v.paid += net(s);
      m.set(k, v);
    }
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [sal]);
  const outstanding = loans.filter(l => l.status !== 'Cleared').reduce((a, l) => a + Number(l.amount ?? 0) - Number(l.repaid ?? 0), 0);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile value={money(sal.filter(s => s.status !== 'Paid').reduce((a, s) => a + net(s), 0))} label="Salaries unpaid" color="red" icon={Banknote} />
        <StatTile value={money(sal.filter(s => s.status === 'Paid').reduce((a, s) => a + net(s), 0))} label="Salaries paid" color="green" icon={Banknote} />
        <StatTile value={money(outstanding)} label="Loans outstanding" color="orange" icon={HandCoins} />
      </div>
      <div className="flex justify-end"><Button variant="outline" onClick={() => exportCsv('salary-report', [{ key: 'm', label: 'Month' }, { key: 'n', label: 'Slips' }, { key: 't', label: 'Total net' }, { key: 'p', label: 'Paid' }], byMonth.map(([k, v]) => ({ m: monthLabel(k), n: v.n, t: v.total, p: v.paid })))}>Export CSV</Button></div>
      <SimpleRows head={['Month', 'Slips', 'Total net', 'Paid', 'Unpaid']} empty="No salaries yet." rows={byMonth.map(([k, v]) => [monthLabel(k), v.n, money(v.total), money(v.paid), money(v.total - v.paid)])} />
    </div>
  );
}

function Payroll() {
  const { is } = useRole();
  const ok = is('Super Admin', 'Accountant');
  return (
    <div className="space-y-4">
      <PageHeader title="Salary & Loan Management" icon={Banknote} />
      <Tabs defaultValue="salaries">
        <TabsList className="mb-4"><TabsTrigger value="salaries">Manage salaries</TabsTrigger><TabsTrigger value="loans">Loans</TabsTrigger><TabsTrigger value="report">Salary & loan reports</TabsTrigger></TabsList>
        <TabsContent value="salaries"><ModuleManager module="salaries" canEdit={ok} defaults={{ status: 'Unpaid', salaryMonth: `${todayIso().slice(0, 7)}-01` }} toolbar={<Generate />} rowActions={r => <PayButton row={r} />} /></TabsContent>
        <TabsContent value="loans"><ModuleManager module="loans" canEdit={ok} defaults={{ status: 'Active', issuedOn: todayIso(), repaid: 0 }} /></TabsContent>
        <TabsContent value="report"><SalaryReport /></TabsContent>
      </Tabs>
    </div>
  );
}
