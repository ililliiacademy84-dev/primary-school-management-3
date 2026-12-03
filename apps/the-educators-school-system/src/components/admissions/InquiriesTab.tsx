import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreVertical, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DataTable } from '../DataTable';
import { StatusBadge } from '../kit';
import { ConfirmDelete } from '../ConfirmDelete';
import { deleteInquiry, listInquiries, saveInquiry, type StudentInput } from '../../lib/students.functions';
import { structureQuery } from '../../lib/queries';
import { dateLabel, fromIso, toIso } from '../../lib/util';
import { DatePicker } from '@project/components/ui/date-picker';
import { emptyStudent } from '../StudentForm';

type Inq = Awaited<ReturnType<typeof listInquiries>>[number];
const STATUSES = ['New', 'Follow Up', 'Converted', 'Closed'] as const;
const SOURCES = ['Walk-in', 'Phone', 'Website', 'Referral', 'Social media', 'Other'] as const;

export function InquiriesTab({ onConvert }: { onConvert: (s: StudentInput, inquiryId: string) => void }) {
  const { data = [] } = useQuery({ queryKey: ['inquiries'], queryFn: () => listInquiries() });
  const { data: st } = useQuery(structureQuery);
  const [editing, setEditing] = useState<Partial<Inq> | null>(null);
  const [deleting, setDeleting] = useState<Inq | null>(null);
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: (id: string) => deleteInquiry({ data: { id } }),
    onSuccess: () => { setDeleting(null); return qc.invalidateQueries({ queryKey: ['inquiries'] }); },
    onError: e => toast.error(e.message),
  });
  const className = (id: string | null) => st?.classes.find(c => c.id === id)?.name ?? '—';
  const columns = useMemo<ColumnDef<Inq>[]>(() => [
    { accessorKey: 'childName', header: 'Child' },
    { accessorKey: 'guardianName', header: 'Guardian' },
    { accessorKey: 'phone', header: 'Phone' },
    { accessorKey: 'source', header: 'Source' },
    { id: 'class', header: 'Class wanted', accessorFn: r => className(r.classId) },
    { accessorKey: 'status', header: 'Status', cell: c => <StatusBadge status={c.row.original.status} /> },
    { accessorKey: 'createdAt', header: 'Received', cell: c => dateLabel(c.row.original.inquiryDate || c.row.original.createdAt) },
    { id: 'a', header: '', enableSorting: false, cell: ({ row: { original: r } }) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditing(r)}>Edit / follow up</DropdownMenuItem>
          <DropdownMenuItem onClick={() => {
            const sec = st?.sections.find(s => s.classId === r.classId);
            onConvert({ ...emptyStudent, fullName: r.childName, guardianName: r.guardianName, guardianPhone: r.phone, sectionId: sec?.id ?? '' }, r.id);
          }}>Admit this child</DropdownMenuItem>
          <DropdownMenuItem className="text-destructive" onClick={() => setDeleting(r)}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ) },
  ], [st]);
  return (
    <>
      <DataTable data={data} columns={columns} searchPlaceholder="Search inquiries…" emptyText="No inquiries yet."
        toolbar={<Button className="ml-auto" onClick={() => setEditing({ status: 'New' })}><Plus className="mr-1.5 h-4 w-4" />New inquiry</Button>} />
      {editing && <InquiryDialog initial={editing} onClose={() => setEditing(null)} />}
      <ConfirmDelete open={!!deleting} title="Delete inquiry?" description={`${deleting?.childName ?? ''} will be removed.`} pending={del.isPending}
        onCancel={() => setDeleting(null)} onConfirm={() => deleting && del.mutate(deleting.id)} />
    </>
  );
}

function InquiryDialog({ initial, onClose }: { initial: Partial<Inq>; onClose: () => void }) {
  const [v, setV] = useState({ childName: initial.childName ?? '', guardianName: initial.guardianName ?? '', phone: initial.phone ?? '', classId: initial.classId ?? null, notes: initial.notes ?? '', status: initial.status ?? 'New', email: initial.email ?? '', source: initial.source ?? 'Walk-in', inquiryDate: initial.inquiryDate ?? '' });
  const { data: st } = useQuery(structureQuery);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveInquiry({ data: { ...v, id: initial.id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['inquiries'] }); toast.success('Inquiry saved'); onClose(); },
    onError: e => toast.error(e.message),
  });
  const emailOk = !v.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email);
  const valid = v.childName.length >= 2 && v.guardianName.length >= 2 && v.phone.length >= 7 && emailOk;
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{initial.id ? 'Edit inquiry' : 'New admission inquiry'}</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Child name</Label><Input value={v.childName} onChange={e => setV({ ...v, childName: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Guardian name</Label><Input value={v.guardianName} onChange={e => setV({ ...v, guardianName: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Phone</Label><Input value={v.phone} onChange={e => setV({ ...v, phone: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={v.email} onChange={e => setV({ ...v, email: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Source</Label>
            <Select value={v.source} onValueChange={x => setV({ ...v, source: x as typeof v.source })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{SOURCES.map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Inquiry date</Label><DatePicker value={fromIso(v.inquiryDate)} onChange={d => setV({ ...v, inquiryDate: d ? toIso(d) : '' })} /></div>
          <div className="space-y-1.5"><Label>Class wanted</Label>
            <Select value={v.classId ?? undefined} onValueChange={x => setV({ ...v, classId: x })}>
              <SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger>
              <SelectContent>{st?.classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Status</Label>
            <Select value={v.status} onValueChange={x => setV({ ...v, status: x as typeof v.status })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Notes</Label><Textarea value={v.notes} onChange={e => setV({ ...v, notes: e.target.value })} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!valid || save.isPending} onClick={() => save.mutate()}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
