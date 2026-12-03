import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { meQuery } from '../../lib/queries';
import { AdminDashboard } from '../../components/dashboard/AdminDashboard';
import { TeacherDashboard } from '../../components/dashboard/TeacherDashboard';
import { RoleDashboard } from '../../components/dashboard/RoleDashboard';

export const Route = createFileRoute('/_app/')({
  head: () => ({ meta: [{ title: 'Dashboard | The Educators' }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(meQuery);
  const role = data.staff?.role;
  if (role === 'Teacher' || role === 'Homeroom Teacher') return <TeacherDashboard />;
  if (role === 'Super Admin' || role === 'Accountant') return <AdminDashboard session={data.session} />;
  return <RoleDashboard role={role ?? ''} name={data.staff?.name ?? ''} />;
}
