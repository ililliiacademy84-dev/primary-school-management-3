import { createFileRoute } from '@tanstack/react-router';
import { Globe } from 'lucide-react';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';

export const Route = createFileRoute('/_app/website')({
  head: () => ({ meta: [{ title: 'Website Management | The Educators' }] }),
  component: () => (
    <div className="space-y-4">
      <PageHeader title="Website Management" icon={Globe} />
      <p className="text-sm text-muted-foreground">General info, gallery and which classes show on the school website.</p>
      <ModuleManager module="website" canEdit defaults={{ section: 'General', visible: true }} />
    </div>
  ),
});
