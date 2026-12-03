import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ListChecks } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';
import { Submissions } from '../../components/coursework/Submissions';
import { GroupMembers } from '../../components/coursework/GroupMembers';
import { QrAttendance } from '../../components/coursework/QrAttendance';

export const Route = createFileRoute('/_app/coursework')({
  head: () => ({ meta: [{ title: 'Tasks, Projects & QR Attendance | The Educators' }] }),
  component: Coursework,
});

function Coursework() {
  const [group, setGroup] = useState<{ id: string; name: string } | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader title="Tasks, Projects & QR Attendance" icon={ListChecks} />
      <Tabs defaultValue="tasks">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="tasks">Tasks & projects</TabsTrigger><TabsTrigger value="subs">Submissions & grading</TabsTrigger><TabsTrigger value="groups">Student groups</TabsTrigger><TabsTrigger value="qr">QR attendance</TabsTrigger></TabsList>
        <TabsContent value="tasks"><ModuleManager module="assignments" canEdit defaults={{ kind: 'Task', submissionStatus: 'Open', maxScore: 100 }} /></TabsContent>
        <TabsContent value="subs"><Submissions /></TabsContent>
        <TabsContent value="groups"><ModuleManager module="groups" canEdit rowActions={r => <Button size="sm" variant="outline" className="h-7" onClick={() => setGroup({ id: r.id, name: String(r.groupName ?? '') })}>Members</Button>} /></TabsContent>
        <TabsContent value="qr"><QrAttendance /></TabsContent>
      </Tabs>
      {group && <GroupMembers groupId={group.id} name={group.name} onClose={() => setGroup(null)} />}
    </div>
  );
}
