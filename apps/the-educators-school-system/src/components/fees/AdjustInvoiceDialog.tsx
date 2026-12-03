import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { updateInvoice, type InvoiceView } from '../../lib/fees.functions';
import { money } from '../../lib/util';

/** From Project 2: change an invoice's discount or add a late fee. */
export function AdjustInvoiceDialog({ invoice, onClose }: { invoice: InvoiceView | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [discount, setDiscount] = useState(0);
  const [lateFee, setLateFee] = useState(0);
  useEffect(() => { if (invoice) { setDiscount(invoice.discount); setLateFee(invoice.lateFee); } }, [invoice]);
  const m = useMutation({
    mutationFn: () => updateInvoice({ data: { id: invoice!.id, discount, lateFee } }),
    onSuccess: async () => { toast.success('Invoice updated'); await qc.invalidateQueries({ queryKey: ['feeInvoices'] }); onClose(); },
    onError: e => toast.error(e.message),
  });
  if (!invoice) return null;
  const net = invoice.amount - discount + lateFee;
  const err = discount > invoice.amount ? 'Discount cannot be more than the invoice amount' : '';
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Discount & late fee</DialogTitle><DialogDescription>INV-{String(invoice.number).padStart(4, '0')} · {invoice.studentName} · fee {money(invoice.amount)}</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Discount</Label><Input type="number" min={0} value={discount} onChange={e => setDiscount(Math.max(0, Number(e.target.value) || 0))} /></div>
          <div className="space-y-1.5"><Label>Late fee</Label><Input type="number" min={0} value={lateFee} onChange={e => setLateFee(Math.max(0, Number(e.target.value) || 0))} /></div>
        </div>
        <p className="text-sm text-muted-foreground">New total {money(net)} · paid {money(invoice.paid)} · balance {money(Math.max(net - invoice.paid, 0))}</p>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!!err || m.isPending} onClick={() => m.mutate()}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
