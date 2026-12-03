import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreVertical, Plus, UsersRound } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Switch } from '@project/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DataTable } from '../../components/DataTable';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { Avatar, PageHeader, StatusBadge } from '../../components/kit';
import { deleteStaff, saveStaff } from '../../lib/school.functions';
import { structureQuery } from '../../lib/queries';
import type { getStructure } from '../../lib/core.functions';
import { LEVELS, ROLES, ROLE_LABEL, fromIso, money, toIso } from '../../lib/util';
import { Checkbox } from '@project/components/ui/checkbox';
import { DatePicker } from '@project/components/ui/date-picker';

export const Route = createFileRoute('/_app/staff')({
  head: () => ({ meta: [{ title: 'Staff | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: StaffPage,
});

type Staff = Awaited<ReturnType<typeof getStructure>>['staff'][number];
const schema = z.object({ name: z.string().min(2, { error: 'Enter a name' }), email: z.email({ error: 'Enter a valid email' }) });

function StaffPage() {
  const { data } = useSuspenseQuery(structureQuery);
  const [edit, setEdit] = useState<Partial<Staff> | null>(null);
  const [del, setDel] = useState<Staff | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => deleteStaff({ data: { id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['structure'] }); setDel(null); }, onError: e => { toast.error(e.message); setDel(null); },
  });
  const columns = useMemo<ColumnDef<Staff>[]>(() => [
    { accessorKey: 'name', header: 'Name', cell: c => <span className="flex items-center gap-2"><Avatar name={c.row.original.name} />{c.row.original.name}</span> },
    { accessorKey: 'staffId', header: 'ID' },
    { accessorKey: 'role', header: 'Role' },
    { id: 'lv', header: 'Levels', accessorFn: r => r.levels.join(', ') },
    { accessorKey: 'qualification', header: 'Qualification' },
    { accessorKey: 'email', header: 'Sign-in email' },
    { accessorKey: 'phone', header: 'Phone' },
    { accessorKey: 'monthlySalary', header: 'Salary', cell: c => money(c.row.original.monthlySalary) },
    { id: 'st', header: 'Status', accessorFn: r => r.active ? 'Active' : 'Closed', cell: c => <StatusBadge status={c.row.original.active ? 'Active' : 'Closed'} /> },
    { id: 'a', header: '', cell: ({ row: { original: s } }) => (
      <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => setEdit(s)}>Edit</DropdownMenuItem><DropdownMenuItem className="text-destructive" onClick={() => setDel(s)}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    ) },
  ], []);
  return (
    <div>
      <PageHeader title="Teachers & Staff" icon={UsersRound}><Button onClick={() => setEdit({ role: 'Teacher', gender: 'Female', active: true, monthlySalary: 0 })}><Plus className="mr-1.5 h-4 w-4" />Add staff</Button></PageHeader>
      <p className="mb-4 text-sm text-muted-foreground">Staff sign in with their email and a one-time code. Their role decides what they can open.</p>
      <DataTable data={data.staff} columns={columns} searchPlaceholder="Search staff…" />
      {edit && <StaffDialog initial={edit} onClose={() => setEdit(null)} />}
      <ConfirmDelete open={!!del} title={`Remove ${del?.name}?`} description="They will no longer be able to sign in." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

function StaffDialog({ initial, onClose }: { initial: Partial<Staff>; onClose: () => void }) {
  const [v, setV] = useState({ name: initial.name ?? '', email: initial.email ?? '', phone: initial.phone ?? '', role: (initial.role ?? 'Teacher') as 'Teacher', gender: (initial.gender || 'Female') as 'Female', monthlySalary: initial.monthlySalary ?? 0, active: initial.active ?? true,
    staffId: initial.staffId ?? '', qualification: initial.qualification ?? '', specialization: initial.specialization ?? '', employmentDate: initial.employmentDate ?? null as string | null, levels: initial.levels ?? [] as string[], employmentStatus: (initial.employmentStatus ?? 'Active') as 'Active' | 'On Leave' | 'Resigned' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveStaff({ data: { id: initial.id, ...v } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['structure'] }); toast.success('Staff saved'); onClose(); }, onError: e => toast.error(e.message),
  });
  const submit = () => {
    const r = schema.safeParse(v);
    if (!r.success) return setErrors(Object.fromEntries(r.error.issues.map(i => [String(i.path[0]), i.message])));
    save.mutate();
  };
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{initial.id ? 'Edit staff' : 'Add staff'}</DialogTitle><DialogDescription>The email is what they use to sign in.</DialogDescription></DialogHeader>
        <div className="grid max-h-[65vh] gap-3 overflow-y-auto sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Full name</Label><Input value={v.name} onChange={e => setV({ ...v, name: e.target.value })} />{errors.name && <p className="text-xs text-destructive">{errors.name}</p>}</div>
          <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={v.email} onChange={e => setV({ ...v, email: e.target.value })} />{errors.email && <p className="text-xs text-destructive">{errors.email}</p>}</div>
          <div className="space-y-1.5"><Label>Phone</Label><Input value={v.phone} onChange={e => setV({ ...v, phone: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Role</Label><Select value={v.role} onValueChange={r => setV({ ...v, role: r as 'Teacher' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ROLES.map(r => <SelectItem key={r} value={r}>{ROLE_LABEL[r] ?? r}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Gender</Label><Select value={v.gender} onValueChange={g => setV({ ...v, gender: g as 'Female' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Female">Female</SelectItem><SelectItem value="Male">Male</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Monthly salary</Label><Input type="number" value={v.monthlySalary} onChange={e => setV({ ...v, monthlySalary: Number(e.target.value) || 0 })} /></div>
          <div className="space-y-1.5"><Label>Staff / Teacher ID</Label><Input value={v.staffId} onChange={e => setV({ ...v, staffId: e.target.value })} placeholder="TCH-014" /></div>
          <div className="space-y-1.5"><Label>Employment date</Label><DatePicker value={fromIso(v.employmentDate)} onChange={d => setV({ ...v, employmentDate: d ? toIso(d) : null })} /></div>
          <div className="space-y-1.5"><Label>Qualification</Label><Input value={v.qualification} onChange={e => setV({ ...v, qualification: e.target.value })} placeholder="Diploma in Education" /></div>
          <div className="space-y-1.5"><Label>Specialization</Label><Input value={v.specialization} onChange={e => setV({ ...v, specialization: e.target.value })} placeholder="Mathematics" /></div>
          <div className="space-y-1.5"><Label>Employment status</Label><Select value={v.employmentStatus} onValueChange={x => setV({ ...v, employmentStatus: x as 'Active' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['Active', 'On Leave', 'Resigned'].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Assigned educational levels</Label><div className="flex flex-wrap gap-3 text-sm">{LEVELS.map(l => (
            <label key={l} className="flex items-center gap-1.5"><Checkbox checked={v.levels.includes(l)} onCheckedChange={c => setV({ ...v, levels: c ? [...v.levels, l] : v.levels.filter(x => x !== l) })} />{l}</label>))}</div></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><Switch checked={v.active} onCheckedChange={a => setV({ ...v, active: a })} />Active (can sign in)</label>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={save.isPending} onClick={submit}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
