import { useState } from 'react';
import { createFileRoute, Link, notFound, useNavigate } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft, LogOut, Pencil, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { Avatar, Empty, SimpleRows, StatusBadge } from '../../../components/kit';
import { ConfirmDelete } from '../../../components/ConfirmDelete';
import { StudentForm } from '../../../components/StudentForm';
import { deleteStudent, getStudentProfile, setStudentStatus, updateStudent, type StudentInput } from '../../../lib/students.functions';
import { meQuery, structureQuery } from '../../../lib/queries';
import { dateLabel, money, monthLabel } from '../../../lib/util';

const profileQuery = (id: string) => queryOptions({ queryKey: ['students', 'detail', id], queryFn: () => getStudentProfile({ data: { id } }) });

export const Route = createFileRoute('/_app/students/$id')({
  loader: async ({ context, params }) => {
    const [p] = await Promise.all([context.queryClient.query(profileQuery(params.id)), context.queryClient.query(structureQuery)]);
    if (!p) throw notFound();
  },
  head: () => ({ meta: [{ title: 'Student profile | The Educators' }] }),
  notFoundComponent: () => <Empty text="Student not found." />,
  component: Profile,
});

function Profile() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(profileQuery(id));
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const isOffice = ['Super Admin', 'Accountant', 'Registrar', 'School Director'].includes(me.staff?.role ?? '');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const qc = useQueryClient();
  const nav = useNavigate();
  const refresh = () => qc.invalidateQueries({ queryKey: ['students'] });
  const status = useMutation({
    mutationFn: (s: 'Active' | 'Transferred' | 'Archived') => setStudentStatus({ data: { id, status: s } }),
    onSuccess: () => { toast.success('Status updated'); return refresh(); }, onError: e => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: () => deleteStudent({ data: { id } }),
    onSuccess: async () => { await refresh(); nav({ to: '/students' }); }, onError: e => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: (v: StudentInput) => updateStudent({ data: { ...v, id } }),
    onSuccess: async () => { await refresh(); qc.invalidateQueries({ queryKey: ['structure'] }); setEditing(false); toast.success('Saved'); }, onError: e => toast.error(e.message),
  });
  if (!data) return null;
  const s = data.student;
  const section = st.sections.find(x => x.id === s.sectionId)?.label ?? '—';
  const att = data.attendance; const totalDays = Object.values(att).reduce((a, b) => a + b, 0);
  const pct = totalDays ? Math.round((((att.Present ?? 0) + (att.Late ?? 0)) / totalDays) * 100) : 0;
  const balance = data.invoices.reduce((a, i) => a + Math.max(i.net - i.paid, 0), 0);
  const info: [string, string][] = [['Admission no.', String(s.admissionNumber)], ['Class', section], ['Gender', s.gender], ['Date of birth', dateLabel(s.dateOfBirth)], ['Guardian', s.guardianName], ['Phone', s.guardianPhone], ['Family code', s.familyCode || '—'], ['Admitted', dateLabel(s.admissionDate)], ['Monthly discount', money(s.feeDiscount)], ['Address', s.address || '—']];
  return (
    <div className="space-y-5">
      <Link to="/students" className="inline-flex items-center gap-1 text-sm text-primary"><ArrowLeft className="h-4 w-4" />All students</Link>
      <div className="flex flex-col gap-5 rounded-lg border bg-card p-5 shadow-sm md:flex-row">
        <Avatar name={s.fullName} photo={s.photo} className="h-28 w-28 text-3xl" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{s.fullName}</h1><StatusBadge status={s.status} /></div>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm lg:grid-cols-4">
            {info.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        </div>
        {isOffice && (
          <div className="flex flex-row flex-wrap gap-2 md:flex-col">
            <Button size="sm" onClick={() => setEditing(true)}><Pencil className="mr-1.5 h-4 w-4" />Edit</Button>
            <Button size="sm" variant="outline" asChild><Link to="/print/admission/$id" params={{ id }}><Printer className="mr-1.5 h-4 w-4" />Admission form</Link></Button>
            {s.status === 'Active'
              ? <Button size="sm" variant="outline" onClick={() => status.mutate('Transferred')}><LogOut className="mr-1.5 h-4 w-4" />Transfer out</Button>
              : <Button size="sm" variant="outline" onClick={() => status.mutate('Active')}><RotateCcw className="mr-1.5 h-4 w-4" />Re-activate</Button>}
            {s.status !== 'Archived' && <Button size="sm" variant="outline" onClick={() => status.mutate('Archived')}>Archive record</Button>}
            <Button size="sm" variant="outline" className="text-destructive" onClick={() => setDeleting(true)}><Trash2 className="mr-1.5 h-4 w-4" />Delete</Button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg bg-tile-green p-4 text-white"><div className="text-2xl font-bold">{pct}%</div><div className="text-sm">Attendance ({totalDays} days)</div></div>
        <div className="rounded-lg bg-tile-red p-4 text-white"><div className="text-2xl font-bold">{money(balance)}</div><div className="text-sm">Fee balance</div></div>
        <div className="rounded-lg bg-tile-blue p-4 text-white"><div className="text-2xl font-bold">{data.marks.length}</div><div className="text-sm">Marks recorded</div></div>
      </div>
      <Tabs defaultValue={isOffice ? 'fees' : 'results'}>
        <TabsList className="h-auto flex-wrap">{isOffice && <TabsTrigger value="fees">Fee history</TabsTrigger>}<TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger><TabsTrigger value="history">Enrollment history</TabsTrigger>
          {data.canSeeHealth && <TabsTrigger value="health">Health</TabsTrigger>}</TabsList>
        <TabsContent value="attendance">
          <SimpleRows head={['Date', 'Status']} empty="No attendance recorded yet."
            rows={data.recentAttendance.map(a => [dateLabel(a.date), <StatusBadge key="s" status={a.status} />])} />
        </TabsContent>
        <TabsContent value="history">
          <SimpleRows head={['Date', 'Event', 'From', 'To', 'Academic year', 'Recorded by']} empty="No enrollment events yet. Admissions, promotions, repeats, transfers and section changes are recorded here."
            rows={data.history.map(h => [dateLabel(h.date), h.event, h.from || '—', h.to || '—', h.year || '—', h.by || '—'])} />
        </TabsContent>
        {data.canSeeHealth && <TabsContent value="health">
          <SimpleRows head={['Date', 'Record', 'Type', 'Severity', 'Status']} empty="No health records."
            rows={data.health.map(h => [dateLabel(h.date), h.title, h.type || '—', h.severity || '—', h.status ? <StatusBadge key="s" status={h.status} /> : '—'])} />
        </TabsContent>}
        {isOffice && <TabsContent value="fees">
          <SimpleRows head={['Invoice', 'Month', 'Amount', 'Paid', 'Balance', 'Status']} empty="No invoices yet."
            rows={data.invoices.map(i => [`INV-${String(i.number).padStart(4, '0')}`, monthLabel(i.month), money(i.net), money(i.paid), money(Math.max(i.net - i.paid, 0)), <StatusBadge key="s" status={i.status} />])} />
        </TabsContent>}
        <TabsContent value="results">
          <SimpleRows head={['Exam', 'Subject', 'Marks', 'Remark']} empty="No marks recorded yet."
            rows={data.marks.map(m => [m.exam, m.subject, `${m.marks} / ${m.total}`, m.remark || '—'])} />
        </TabsContent>
      </Tabs>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-4xl"><DialogHeader><DialogTitle>Edit student</DialogTitle></DialogHeader>
          <StudentForm initial={{ fullName: s.fullName, sectionId: s.sectionId, dateOfBirth: s.dateOfBirth, gender: (s.gender as 'Male') || 'Female', guardianName: s.guardianName, guardianPhone: s.guardianPhone, familyCode: s.familyCode, address: s.address, photoUrl: s.photo, feeDiscount: s.feeDiscount, emergencyName: s.emergencyName, emergencyPhone: s.emergencyPhone, academicYear: s.academicYear, studentEmail: s.studentEmail, guardianEmail: s.guardianEmail }}
            submitLabel="Save changes" pending={update.isPending} onSubmit={v => update.mutate(v)} />
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={deleting} title="Delete this student?" description="This removes the student record permanently. Consider 'Transfer out' to keep history." pending={del.isPending} onCancel={() => setDeleting(false)} onConfirm={() => del.mutate()} />
    </div>
  );
}

