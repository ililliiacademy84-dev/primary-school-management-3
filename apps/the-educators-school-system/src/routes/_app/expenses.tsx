import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreVertical, Paperclip, Plus, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DataTable } from '../../components/DataTable';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { PageHeader, StatTile } from '../../components/kit';
import { deleteExpense, listExpenses, saveExpense } from '../../lib/academics.functions';
import { dateLabel, fromIso, num, toIso, todayIso } from '../../lib/util';

const expensesQuery = queryOptions({ queryKey: ['expenses'], queryFn: () => listExpenses() });
type Exp = Awaited<ReturnType<typeof listExpenses>>[number];
const BASE_CATS = ['Utilities', 'Stationery', 'Maintenance', 'Transport', 'Salaries', 'Other'];

export const Route = createFileRoute('/_app/expenses')({
  head: () => ({ meta: [{ title: 'Expenses | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(expensesQuery),
  component: Expenses,
});

function Expenses() {
  const { data } = useSuspenseQuery(expensesQuery);
  const [edit, setEdit] = useState<Partial<Exp> | null>(null);
  const [del, setDel] = useState<Exp | null>(null);
  const [cat, setCat] = useState('all');
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => deleteExpense({ data: { id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['expenses'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setDel(null); }, onError: e => toast.error(e.message),
  });
  const cats = useMemo(() => [...new Set([...BASE_CATS, ...data.map(d => d.category)])], [data]);
  const today = todayIso();
  const month = data.filter(e => e.date.slice(0, 7) === today.slice(0, 7)).reduce((a, e) => a + e.amount, 0);
  const year = data.filter(e => e.date.slice(0, 4) === today.slice(0, 4)).reduce((a, e) => a + e.amount, 0);
  const byCat = Object.entries(data.reduce<Record<string, number>>((a, e) => ({ ...a, [e.category]: (a[e.category] ?? 0) + e.amount }), {})).sort((a, b) => b[1] - a[1])[0];
  const rows = cat === 'all' ? data : data.filter(d => d.category === cat);
  const columns = useMemo<ColumnDef<Exp>[]>(() => [
    { accessorKey: 'date', header: 'Date', cell: c => dateLabel(c.row.original.date) },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'amount', header: 'Amount', cell: c => num(c.row.original.amount) },
    { id: 'r', header: 'Receipt', cell: c => c.row.original.receipt ? <a href={c.row.original.receipt.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><Paperclip className="h-3.5 w-3.5" />View</a> : '—' },
    { id: 'a', header: '', cell: ({ row: { original: e } }) => (
      <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => setEdit(e)}>Edit</DropdownMenuItem><DropdownMenuItem className="text-destructive" onClick={() => setDel(e)}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    ) },
  ], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Expense Management" icon={TrendingDown}><Button onClick={() => setEdit({ date: today, category: 'Other' })}><Plus className="mr-1.5 h-4 w-4" />Add Expense</Button></PageHeader>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile value={num(month)} label="This month" color="red" icon={TrendingDown} />
        <StatTile value={num(year)} label="This year" color="orange" icon={TrendingDown} />
        <StatTile value={byCat?.[0] ?? '—'} label="Top category" color="gray" icon={Paperclip} />
      </div>
      <DataTable data={rows} columns={columns} searchPlaceholder="Search expenses…" emptyText="No expenses recorded."
        toolbar={<Select value={cat} onValueChange={setCat}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{cats.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>} />
      {edit && <ExpenseDialog initial={edit} cats={cats} onClose={() => setEdit(null)} />}
      <ConfirmDelete open={!!del} title="Delete expense?" description={del?.title ?? ''} pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

function ExpenseDialog({ initial, cats, onClose }: { initial: Partial<Exp>; cats: string[]; onClose: () => void }) {
  const [v, setV] = useState({ title: initial.title ?? '', date: initial.date?.slice(0, 10) ?? todayIso(), category: initial.category ?? 'Other', amount: initial.amount ?? 0, receiptUrl: initial.receipt?.url ?? null as string | null });
  const [newCat, setNewCat] = useState('');
  const { upload, isUploading } = useUpload();
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveExpense({ data: { id: initial.id, ...v, category: newCat.trim() || v.category } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['expenses'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.success('Expense saved'); onClose(); }, onError: e => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{initial.id ? 'Edit expense' : 'Add expense'}</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>Title</Label><Input value={v.title} onChange={e => setV({ ...v, title: e.target.value })} placeholder="Electricity bill" /></div>
          <div className="space-y-1.5"><Label>Date</Label><DatePicker value={fromIso(v.date)} onChange={d => d && setV({ ...v, date: toIso(d) })} /></div>
          <div className="space-y-1.5"><Label>Amount (KES)</Label><Input type="number" value={v.amount} onChange={e => setV({ ...v, amount: Number(e.target.value) || 0 })} /></div>
          <div className="space-y-1.5"><Label>Category</Label><Select value={v.category} onValueChange={c => setV({ ...v, category: c })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{cats.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>…or new category</Label><Input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="e.g. Sports" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Receipt (photo or PDF)</Label>
            <div className="flex items-center gap-2">
              <Input type="file" accept="image/*,application/pdf" disabled={isUploading} onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { setV({ ...v, receiptUrl: (await upload(f)).url }); } catch { toast.error('Upload failed'); } }} />
              {v.receiptUrl && <a href={v.receiptUrl} target="_blank" rel="noreferrer" className="text-sm text-primary">View</a>}
            </div>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={v.title.trim().length < 2 || v.amount <= 0 || save.isPending || isUploading} onClick={() => save.mutate()}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
