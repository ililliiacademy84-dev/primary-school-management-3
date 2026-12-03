import { useState } from 'react';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Checkbox } from '@project/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { adjustClassFees, generateFees, listFeeTypes, recordPayment, type InvoiceView } from '../../lib/fees.functions';
import { structureQuery } from '../../lib/queries';
import { money, monthLabel, todayIso } from '../../lib/util';

function ClassPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data: st } = useSuspenseQuery(structureQuery);
  const all = value.length === st.classes.length;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between"><Label>Classes</Label><button className="text-xs text-primary" onClick={() => onChange(all ? [] : st.classes.map(c => c.id))}>{all ? 'Clear' : 'Select all'}</button></div>
      <div className="grid grid-cols-2 gap-2 rounded-md border p-3 sm:grid-cols-4">
        {st.classes.map(c => (
          <label key={c.id} className="flex items-center gap-2 text-sm">
            <Checkbox checked={value.includes(c.id)} onCheckedChange={x => onChange(x ? [...value, c.id] : value.filter(v => v !== c.id))} />{c.name}
          </label>
        ))}
      </div>
    </div>
  );
}

const invalidateFees = (qc: ReturnType<typeof useQueryClient>) => Promise.all([
  qc.invalidateQueries({ queryKey: ['feeInvoices'] }), qc.invalidateQueries({ queryKey: ['dashboard'] }), qc.invalidateQueries({ queryKey: ['students'] }),
]);

export function GenerateDialog({ onClose }: { onClose: () => void }) {
  const [classIds, setClassIds] = useState<string[]>([]);
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const [types, setTypes] = useState<string[]>([]);
  const [dueDay, setDueDay] = useState(10);
  const { data: feeTypes = [] } = useQuery({ queryKey: ['feeTypes'], queryFn: () => listFeeTypes() });
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => generateFees({ data: { classIds, month, feeTypeIds: types, dueDay } }),
    onSuccess: async r => { toast.success(`${r.created} invoices created${r.skipped ? `, ${r.skipped} already billed` : ''}`); await invalidateFees(qc); onClose(); },
    onError: e => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Generate monthly fee</DialogTitle><DialogDescription>Each active student gets one invoice: class fee + chosen extras − their discount. Students already billed for the month are skipped.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <ClassPicker value={classIds} onChange={setClassIds} />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Fee month</Label><Input type="month" value={month} onChange={e => setMonth(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Due day of month</Label><Input type="number" min={1} max={28} value={dueDay} onChange={e => setDueDay(Math.min(28, Math.max(1, Number(e.target.value) || 1)))} /></div>
          </div>
          <div className="space-y-1.5"><Label>Extra fee heads</Label>
            <div className="flex flex-wrap gap-3">{feeTypes.map(t => (
              <label key={t.id} className="flex items-center gap-2 text-sm"><Checkbox checked={types.includes(t.id)} onCheckedChange={x => setTypes(x ? [...types, t.id] : types.filter(v => v !== t.id))} />{t.name} ({money(t.amount)})</label>
            ))}</div>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!classIds.length || !month || m.isPending} onClick={() => m.mutate()}>Generate</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdjustDialog({ onClose }: { onClose: () => void }) {
  const [classIds, setClassIds] = useState<string[]>([]);
  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [mode, setMode] = useState<'percent' | 'amount'>('percent');
  const [value, setValue] = useState(10);
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => adjustClassFees({ data: { classIds, direction, mode, value } }),
    onSuccess: async () => { toast.success('Class fees updated'); await qc.invalidateQueries({ queryKey: ['structure'] }); onClose(); },
    onError: e => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Fee increment / decrement</DialogTitle><DialogDescription>Changes the monthly class fee used for future invoices.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <ClassPicker value={classIds} onChange={setClassIds} />
          <div className="grid grid-cols-3 gap-3">
            <Select value={direction} onValueChange={v => setDirection(v as 'increase')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="increase">Increase</SelectItem><SelectItem value="decrease">Decrease</SelectItem></SelectContent></Select>
            <Select value={mode} onValueChange={v => setMode(v as 'percent')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="percent">By percentage</SelectItem><SelectItem value="amount">By amount</SelectItem></SelectContent></Select>
            <Input type="number" min={0} value={value} onChange={e => setValue(Number(e.target.value) || 0)} />
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!classIds.length || value <= 0 || m.isPending} onClick={() => m.mutate()}>Apply</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PaymentDialog({ invoice, onClose }: { invoice: InvoiceView; onClose: () => void }) {
  const [amount, setAmount] = useState(invoice.balance);
  const [method, setMethod] = useState<'Cash' | 'Bank' | 'Mobile Money'>('Cash');
  const [reference, setReference] = useState('');
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => recordPayment({ data: { invoiceId: invoice.id, amount, method, reference } }),
    onSuccess: async r => { toast.success(`Payment recorded — invoice ${r.status.toLowerCase()}`); await invalidateFees(qc); onClose(); },
    onError: e => toast.error(e.message),
  });
  const bad = amount <= 0 || amount > invoice.balance;
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Record payment</DialogTitle><DialogDescription>{invoice.studentName} · {monthLabel(invoice.month)} · balance {money(invoice.balance)}</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Amount</Label><Input type="number" value={amount} onChange={e => setAmount(Number(e.target.value) || 0)} />{bad && <p className="text-xs text-destructive">Enter between 1 and {invoice.balance}</p>}</div>
          <div className="space-y-1.5"><Label>Method</Label><Select value={method} onValueChange={v => setMethod(v as 'Cash')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['Cash', 'Mobile Money', 'Bank'].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Reference (M-Pesa code, slip no.)</Label><Input value={reference} onChange={e => setReference(e.target.value)} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={bad || m.isPending} onClick={() => m.mutate()}>Save payment</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
