import { createFileRoute, Navigate, Outlet, redirect, useRouterState } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { loginHref } from 'zitejs/start';
import { logout } from 'zitejs/auth';
import { Button } from '@project/components/ui/button';
import { AppShell } from '../components/AppShell';
import { StudentShell } from '../components/StudentShell';
import { ParentShell } from '../components/ParentShell';
import { meQuery } from '../lib/queries';
import type { Role } from '../lib/util';

export const Route = createFileRoute('/_app')({
  ssr: 'data-only',
  beforeLoad: ({ context, location }) => {
    if (!context.user) throw redirect({ href: loginHref(location.href), reloadDocument: true });
    return { user: context.user };
  },
  loader: ({ context }) => context.queryClient.query(meQuery),
  component: Layout,
});

function Layout() {
  const { data } = useSuspenseQuery(meQuery);
  const path = useRouterState({ select: st => st.location.pathname });
  if (data.blocked) return <Blocked {...data.blocked} />;
  if (!data.staff && data.student) {
    if (!path.startsWith('/portal')) return <Navigate to="/portal" />;
    return <StudentShell name={data.student.name} photo={data.student.photo} school={data.schoolName}><Outlet /></StudentShell>;
  }
  if (!data.staff && !data.student && data.parent) {
    if (!path.startsWith('/parent')) return <Navigate to="/parent" />;
    return <ParentShell name={data.parent.name} school={data.schoolName}><Outlet /></ParentShell>;
  }
  if (!data.staff) return <NotRegistered />;
  if (path.startsWith('/parent')) return <Navigate to="/" />;
  if (path.startsWith('/portal')) return <Navigate to="/" />;
  return (
    <AppShell role={data.staff.role as Role} name={data.staff.name} photo={data.staff.photo} session={data.session} school={data.schoolName}>
      <Outlet />
    </AppShell>
  );
}

function NotRegistered() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-primary p-6">
      <div className="max-w-md rounded-2xl bg-card p-8 text-center shadow-xl">
        <ShieldAlert className="mx-auto h-12 w-12 text-tile-red" />
        <h1 className="mt-4 text-xl font-semibold">Not registered</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your email isn't on the school's staff or student list. Staff: ask the administrator to add you under Staff Management. Students and parents: ask the school office to add your email to the student's record. Then sign in again.
        </p>
        <Button className="mt-6" onClick={() => logout()}>Sign out</Button>
      </div>
    </div>
  );
}

function Blocked({ status, reason, until }: { status: string; reason: string; until: string | null }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-primary p-6">
      <div className="max-w-md rounded-2xl bg-card p-8 text-center shadow-xl">
        <ShieldAlert className="mx-auto h-12 w-12 text-destructive" />
        <h1 className="mt-4 text-xl font-semibold">Account {status.toLowerCase()}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your access has been {status.toLowerCase()} by the school administrator{until ? ` until ${until}` : ''}.{reason ? ` Reason: ${reason}` : ''} Please contact the school office.
        </p>
        <Button className="mt-6" onClick={() => logout()}>Sign out</Button>
      </div>
    </div>
  );
}
