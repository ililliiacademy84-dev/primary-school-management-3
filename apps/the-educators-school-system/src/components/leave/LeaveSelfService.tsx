import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { SimpleRows, StatusBadge } from '../kit';
import { cancelMyLeave, listMyLeave, requestMyLeave, reviewLeave } from '../../lib/leave.functions';
import type { Row } from '../../lib/modules';
import { dateLabel, fromIso, toIso } from '../../lib/util';

const TYPES = ['Sick', 'Casual', 'Family', 'Other'] as const;
const invalidate = (qc: ReturnType<typeof useQueryClient>) => Promise.all([qc.invalidateQueries({ queryKey: ['leave'] }), qc.invalidateQueries({ queryKey: ['module', 'leave'] })]);

export function MyLeave() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['leave', 'mine'], queryFn: () => listMyLeave() });
  const [open, setOpen] = useState(false);
  const cancel = useMutation({
    mutationFn: (id: string) => cancelMyLeave({ data: { id } }),
    onSuccess: () => { toast.success('Request withdrawn'); return invalidate(qc); }, onError: e => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button onClick={() => setOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Apply for leave</Button></div>
      <SimpleRows head={['Type', 'From', 'To', 'Reason', 'Status', 'Review note', '']} empty={isLoading ? 'Loading…' : 'You have no leave requests yet.'}
        rows={data.map(l => [l.type || '—', dateLabel(l.from), dateLabel(l.to), l.reason, <StatusBadge key="s" status={l.status} />, l.reviewNote || '—',
          l.status === 'Pending' ? <Button key="c" size="sm" variant="ghost" className="h-7" disabled={cancel.isPending} onClick={() => cancel.mutate(l.id)}><Undo2 className="mr-1 h-3.5 w-3.5" />Withdraw</Button> : null])} />
      <ApplyDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function ApplyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [type, setType] = useState<(typeof TYPES)[number]>('Casual');
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [reason, setReason] = useState('');
  const err = !from || !to ? 'Choose both dates' : to < from ? 'End date is before start date' : reason.trim().length < 3 ? 'Give a short reason' : '';
  const m = useMutation({
    mutationFn: () => requestMyLeave({ data: { type, from, to, reason } }),
    onSuccess: async () => { toast.success('Leave request sent'); await invalidate(qc); setFrom(''); setTo(''); setReason(''); onClose(); },
    onError: e => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Apply for leave</DialogTitle><DialogDescription>Your request goes to the director and administrators for approval.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>Leave type</Label>
            <Select value={type} onValueChange={v => setType(v as typeof type)}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>From</Label><DatePicker value={fromIso(from)} onChange={d => setFrom(d ? toIso(d) : '')} /></div>
          <div className="space-y-1.5"><Label>To</Label><DatePicker value={fromIso(to)} onChange={d => setTo(d ? toIso(d) : '')} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Reason</Label><Textarea rows={3} value={reason} onChange={e => setReason(e.target.value)} /></div>
        </div>
        {err && (from || to || reason) && <p className="text-sm text-destructive">{err}</p>}
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!!err || m.isPending} onClick={() => m.mutate()}>Send request</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ReviewLeaveButtons({ row }: { row: Row }) {
  const qc = useQueryClient();
  const [decision, setDecision] = useState<'Approved' | 'Rejected' | null>(null);
  const [note, setNote] = useState('');
  const m = useMutation({
    mutationFn: () => reviewLeave({ data: { id: row.id, status: decision!, note } }),
    onSuccess: async () => { toast.success(`Leave ${decision!.toLowerCase()}`); await invalidate(qc); setDecision(null); setNote(''); },
    onError: e => toast.error(e.message),
  });
  if (row.status === 'Approved' || row.status === 'Rejected') return null;
  return (
    <>
      <Button size="sm" variant="outline" className="h-7" onClick={() => setDecision('Approved')}><Check className="mr-1 h-3.5 w-3.5" />Approve</Button>
      <Button size="sm" variant="ghost" className="h-7" onClick={() => setDecision('Rejected')}><X className="mr-1 h-3.5 w-3.5" />Reject</Button>
      <Dialog open={!!decision} onOpenChange={o => !o && setDecision(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{decision === 'Approved' ? 'Approve' : 'Reject'} leave</DialogTitle><DialogDescription>{String(row.reason ?? '')}</DialogDescription></DialogHeader>
          <div className="space-y-1.5"><Label>Note to the applicant (optional)</Label><Textarea rows={3} value={note} onChange={e => setNote(e.target.value)} /></div>
          <DialogFooter><Button variant="outline" onClick={() => setDecision(null)}>Cancel</Button><Button disabled={m.isPending} onClick={() => m.mutate()}>Confirm</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
