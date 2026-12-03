import { useMemo, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowUpRight, Cake, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { DataTable } from '../../../components/DataTable';
import { Avatar, PageHeader, StatusBadge } from '../../../components/kit';
import { promoteStudents, type StudentView } from '../../../lib/students.functions';
import { meQuery, structureQuery, studentsQuery } from '../../../lib/queries';
import { todayIso } from '../../../lib/util';


export const Route = createFileRoute('/_app/students/')({
  head: () => ({ meta: [{ title: 'Students | The Educators' }] }),
  loader: ({ context }) => Promise.all([context.queryClient.query(studentsQuery), context.queryClient.query(structureQuery)]),
  component: Students,
});

function upcomingBirthday(dob: string | null) {
  if (!dob) return false;
  const t = todayIso();
  const now = new Date(t);
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() + i * 86400000).toISOString().slice(5, 10);
    if (dob.slice(5, 10) === d) return true;
  }
  return false;
}

function Students() {
  const { data } = useSuspenseQuery(studentsQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const isOffice = ['Super Admin', 'Accountant', 'Registrar', 'School Director'].includes(me.staff?.role ?? '');
  const nav = useNavigate();
  const [section, setSection] = useState('all');
  const [status, setStatus] = useState('Active');
  const [birthdays, setBirthdays] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [promoteOpen, setPromoteOpen] = useState(false);
  const label = useMemo(() => new Map(st.sections.map(s => [s.id, s.label])), [st]);
  const rows = useMemo(() => data.filter(s =>
    (section === 'all' || s.sectionId === section) && (status === 'all' || s.status === status) && (!birthdays || upcomingBirthday(s.dateOfBirth))), [data, section, status, birthdays]);
  const toggle = (id: string) => setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const columns = useMemo<ColumnDef<StudentView>[]>(() => [
    ...(isOffice ? [{ id: 'sel', header: '', enableSorting: false, cell: ({ row }: { row: { original: StudentView } }) => (
      <span onClick={e => e.stopPropagation()}><Checkbox checked={selected.has(row.original.id)} onCheckedChange={() => toggle(row.original.id)} /></span>
    ) } as ColumnDef<StudentView>] : []),
    { accessorKey: 'admissionNumber', header: 'Adm. No' },
    { accessorKey: 'fullName', header: 'Name', cell: c => <span className="flex items-center gap-2"><Avatar name={c.row.original.fullName} photo={c.row.original.photo} />{c.row.original.fullName}</span> },
    { id: 'class', header: 'Class', accessorFn: r => label.get(r.sectionId) ?? '—' },
    { accessorKey: 'gender', header: 'Gender' },
    { accessorKey: 'guardianName', header: 'Guardian' },
    { accessorKey: 'guardianPhone', header: 'Phone' },
    { accessorKey: 'status', header: 'Status', cell: c => <StatusBadge status={c.row.original.status} /> },
  ], [label, selected, isOffice]);
  return (
    <div>
      <PageHeader title="Student Information" icon={Users}>
        {isOffice && <Button asChild><Link to="/admissions">Admit Student</Link></Button>}
      </PageHeader>
      <DataTable data={rows} columns={columns} searchPlaceholder="Search name, adm. no, phone…" onRowClick={r => nav({ to: '/students/$id', params: { id: r.id } })}
        toolbar={<>
          <Select value={section} onValueChange={setSection}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All classes</SelectItem>{st.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>{['all', 'Active', 'Transferred', 'Graduated'].map(s => <SelectItem key={s} value={s}>{s === 'all' ? 'Any status' : s}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant={birthdays ? 'default' : 'outline'} onClick={() => setBirthdays(!birthdays)}><Cake className="mr-1.5 h-4 w-4" />Birthdays this week</Button>
          {isOffice && selected.size > 0 && <Button className="bg-tile-green text-white hover:bg-tile-green/90" onClick={() => setPromoteOpen(true)}><ArrowUpRight className="mr-1.5 h-4 w-4" />Promote {selected.size}</Button>}
        </>} />
      <PromoteDialog open={promoteOpen} ids={[...selected]} onClose={done => { setPromoteOpen(false); if (done) setSelected(new Set()); }} />
    </div>
  );
}

function PromoteDialog({ open, ids, onClose }: { open: boolean; ids: string[]; onClose: (done: boolean) => void }) {
  const { data: st } = useSuspenseQuery(structureQuery);
  const [to, setTo] = useState<string>('');
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => promoteStudents({ data: to === 'repeat' ? { ids, toSectionId: null, mode: 'repeat' } : { ids, toSectionId: to === 'graduate' ? null : to, mode: 'promote' } }),
    onSuccess: async r => { toast.success(to === 'repeat' ? `${r.count} students repeat the year` : `${r.count} students moved`); await qc.invalidateQueries({ queryKey: ['students'] }); qc.invalidateQueries({ queryKey: ['structure'] }); onClose(true); },
    onError: e => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={o => !o && onClose(false)}>
      <DialogContent>
        <DialogHeader><DialogTitle>Promote {ids.length} students</DialogTitle><DialogDescription>Move them to a new class and section, have them repeat the year, or mark them graduated. Every move is kept in each student's enrollment history.</DialogDescription></DialogHeader>
        <Select value={to || undefined} onValueChange={setTo}>
          <SelectTrigger><SelectValue placeholder="Choose destination…" /></SelectTrigger>
          <SelectContent>{st.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}<SelectItem value="repeat">Repeat the year (stay in current section)</SelectItem><SelectItem value="graduate">Graduate (leave school)</SelectItem></SelectContent>
        </Select>
        <DialogFooter><Button variant="outline" onClick={() => onClose(false)}>Cancel</Button><Button disabled={!to || m.isPending} onClick={() => m.mutate()}>Promote</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
