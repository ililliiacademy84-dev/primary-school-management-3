import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { ConfirmDelete } from '../ConfirmDelete';
import { Empty } from '../kit';
import { deleteFeeType, listFeeTypes, saveFeeType } from '../../lib/fees.functions';
import { money } from '../../lib/util';

type FT = { id?: string; name: string; amount: number };

export function FeeTypesTab() {
  const { data, isLoading } = useQuery({ queryKey: ['feeTypes'], queryFn: () => listFeeTypes() });
  const [edit, setEdit] = useState<FT | null>(null);
  const [del, setDel] = useState<FT | null>(null);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (v: FT) => saveFeeType({ data: v }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['feeTypes'] }); setEdit(null); toast.success('Fee type saved'); }, onError: e => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteFeeType({ data: { id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['feeTypes'] }); setDel(null); }, onError: e => toast.error(e.message),
  });
  if (isLoading || !data) return <Skeleton className="h-40" />;
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm text-muted-foreground">Fee heads are extras added on top of the class's monthly fee when generating invoices (e.g. Lunch, Activity fee).</p>
      <div className="divide-y rounded-lg border bg-card">
        {data.length === 0 && <Empty text="No fee types yet." />}
        {data.map(t => edit?.id === t.id ? null : (
          <div key={t.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="font-medium">{t.name}</span>
            <div className="flex items-center gap-2"><span className="text-muted-foreground">{money(t.amount)}</span>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDel(t)}><Trash2 className="h-3.5 w-3.5" /></Button></div>
          </div>
        ))}
        {edit && (
          <div className="flex gap-2 p-3">
            <Input placeholder="Fee name" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} />
            <Input type="number" className="w-32" value={edit.amount} onChange={e => setEdit({ ...edit, amount: Number(e.target.value) || 0 })} />
            <Button disabled={edit.name.trim().length < 2 || save.isPending} onClick={() => save.mutate(edit)}>Save</Button>
            <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
          </div>
        )}
      </div>
      {!edit && <Button variant="outline" onClick={() => setEdit({ name: '', amount: 0 })}><Plus className="mr-1.5 h-4 w-4" />Add fee type</Button>}
      <ConfirmDelete open={!!del} title={`Delete ${del?.name}?`} description="Existing invoices keep their amounts." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del?.id && remove.mutate(del.id)} />
    </div>
  );
}
