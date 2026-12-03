import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bus } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader, SimpleRows } from '../../components/kit';
import { ModuleManager, lookupsQuery } from '../../components/ModuleManager';
import { assignStudentExtras, transportReport } from '../../lib/ops.functions';
import { useRole } from '../../lib/useRole';

export const Route = createFileRoute('/_app/transport')({
  head: () => ({ meta: [{ title: 'Transport & Campuses | The Educators' }] }),
  component: TransportPage,
});

type S = Awaited<ReturnType<typeof transportReport>>[number];
function PickCell({ value, options, onChange }: { value: string | null; options: { id: string; label: string }[]; onChange: (v: string | null) => void }) {
  return (
    <Select value={value ?? 'none'} onValueChange={v => onChange(v === 'none' ? null : v)}>
      <SelectTrigger className="h-8 w-44"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="none">— None —</SelectItem>{options.map(o => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function Assign() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['students', 'transport'], queryFn: () => transportReport() });
  const { data: lk } = useQuery(lookupsQuery);
  const [q, setQ] = useState('');
  const [route, setRoute] = useState('all');
  const save = useMutation({
    mutationFn: (s: S) => assignStudentExtras({ data: { studentId: s.id, routeId: s.routeId, campusId: s.campusId } }),
    onMutate: s => qc.setQueryData<S[]>(['students', 'transport'], old => old?.map(o => (o.id === s.id ? s : o))),
    onError: e => { toast.error(e.message); qc.invalidateQueries({ queryKey: ['students', 'transport'] }); },
  });
  if (isLoading || !lk) return <Skeleton className="h-64" />;
  const rows = (data ?? []).filter(s => s.name.toLowerCase().includes(q.toLowerCase()) && (route === 'all' || s.routeId === route));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input placeholder="Search student…" value={q} onChange={e => setQ(e.target.value)} className="sm:w-64" />
        <Select value={route} onValueChange={setRoute}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All routes</SelectItem>{lk.routes.map(r => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}</SelectContent></Select>
        <span className="ms-auto self-center text-sm text-muted-foreground">{rows.length} students</span>
      </div>
      <SimpleRows head={['Adm. No', 'Student', 'Guardian phone', 'Transport route', 'Campus']} empty="No students match."
        rows={rows.slice(0, 300).map(s => [s.admissionNumber, s.name, s.phone || '—',
          <PickCell key="r" value={s.routeId} options={lk.routes} onChange={v => save.mutate({ ...s, routeId: v })} />,
          <PickCell key="c" value={s.campusId} options={lk.campuses} onChange={v => save.mutate({ ...s, campusId: v })} />])} />
    </div>
  );
}

function TransportPage() {
  const { is } = useRole();
  return (
    <div className="space-y-4">
      <PageHeader title="Transport & Campuses" icon={Bus} />
      <Tabs defaultValue="routes">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="routes">Manage transport</TabsTrigger><TabsTrigger value="report">Transport report & assignment</TabsTrigger>{is('Super Admin') && <TabsTrigger value="campuses">Manage campuses</TabsTrigger>}</TabsList>
        <TabsContent value="routes"><ModuleManager module="transport" canEdit /></TabsContent>
        <TabsContent value="report"><Assign /></TabsContent>
        {is('Super Admin') && <TabsContent value="campuses"><ModuleManager module="campuses" canEdit /></TabsContent>}
      </Tabs>
    </div>
  );
}
