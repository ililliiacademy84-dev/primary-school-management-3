import { createFileRoute } from '@tanstack/react-router';
import { structureQuery } from '../../lib/queries';
import { KpiDashboard } from '../../components/dashboard/KpiDashboard';

export const Route = createFileRoute('/_app/kpis')({
  head: () => ({ meta: [{ title: 'School KPIs | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: KpiDashboard,
});
