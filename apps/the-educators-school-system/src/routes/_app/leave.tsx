import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, MessageSquareWarning, Plane, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';
import { saveModule } from '../../lib/records.functions';
import type { ModuleKey, Row } from '../../lib/modules';
import { useRole } from '../../lib/useRole';
import { MyLeave, ReviewLeaveButtons } from '../../components/leave/LeaveSelfService';

export const Route = createFileRoute('/_app/leave')({
  head: () => ({ meta: [{ title: 'Leave & Messages | The Educators' }] }),
  component: LeavePage,
});

function StatusButtons({ module, row, options }: { module: ModuleKey; row: Row; options: [string, string] }) {
  const qc = useQueryClient();
  const set = useMutation({
    mutationFn: (status: string) => saveModule({ data: { module, id: row.id, values: { status } } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['module', module] }),
    onError: e => toast.error(e.message),
  });
  if (row.status === options[0] || row.status === options[1]) return null;
  return (
    <>
      <Button size="sm" variant="outline" className="h-7" disabled={set.isPending} onClick={() => set.mutate(options[0])}><Check className="mr-1 h-3.5 w-3.5" />{options[0]}</Button>
      {options[1] !== options[0] && <Button size="sm" variant="ghost" className="h-7" disabled={set.isPending} onClick={() => set.mutate(options[1])}><X className="mr-1 h-3.5 w-3.5" />{options[1]}</Button>}
    </>
  );
}

const isComplaint = (r: Row) => r.kind !== 'Public Message';
const isPublic = (r: Row) => r.kind === 'Public Message';

function LeavePage() {
  const { is } = useRole();
  const approver = is('Super Admin', 'School Director', 'Registrar');
  return (
    <div className="space-y-4">
      <PageHeader title="Leave, Complaints & Messages" icon={Plane} />
      <Tabs defaultValue={approver ? 'leave' : 'mine'}>
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="mine">My leave</TabsTrigger>
          <TabsTrigger value="leave">Leave management</TabsTrigger>
          {approver && <TabsTrigger value="complaints"><MessageSquareWarning className="mr-1.5 h-3.5 w-3.5" />Parent complaints</TabsTrigger>}
          {approver && <TabsTrigger value="public">Public messages</TabsTrigger>}
        </TabsList>
        <TabsContent value="mine"><MyLeave /></TabsContent>
        <TabsContent value="leave">
          <ModuleManager module="leave" canEdit={approver} defaults={{ status: 'Pending', applicantType: 'Staff' }}
            rowActions={approver ? r => <ReviewLeaveButtons row={r} /> : undefined} />
        </TabsContent>
        {approver && <TabsContent value="complaints"><ModuleManager module="complaints" canEdit filter={isComplaint} defaults={{ kind: 'Parent Complaint', status: 'Open' }} rowActions={r => <StatusButtons module="complaints" row={r} options={['Resolved', 'Resolved']} />} /></TabsContent>}
        {approver && <TabsContent value="public"><ModuleManager module="complaints" canEdit filter={isPublic} defaults={{ kind: 'Public Message', status: 'Open' }} rowActions={r => <StatusButtons module="complaints" row={r} options={['Resolved', 'Resolved']} />} /></TabsContent>}
      </Tabs>
    </div>
  );
}
