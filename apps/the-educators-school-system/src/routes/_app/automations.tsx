import { createFileRoute } from '@tanstack/react-router';
import { Workflow } from 'lucide-react';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';

export const Route = createFileRoute('/_app/automations')({
  head: () => ({ meta: [{ title: 'Automation Settings | The Educators' }] }),
  component: () => (
    <div className="space-y-4">
      <PageHeader title="Automation Settings" icon={Workflow} />
      <p className="text-sm text-muted-foreground">Settings for auto fee generation, auto salary generation and other recurring school tasks. These record the school's chosen schedule; they don't run on their own yet.</p>
      <ModuleManager module="automations" canEdit defaults={{ frequency: 'Monthly', enabled: true }} />
    </div>
  ),
});
