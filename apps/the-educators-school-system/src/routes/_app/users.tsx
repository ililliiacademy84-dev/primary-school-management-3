import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { PageHeader, Panel } from '../../components/kit';
import { listAppUsers } from '../../lib/users.functions';
import { ROLE_LABEL } from '../../lib/util';

export const Route = createFileRoute('/_app/users')({
  head: () => ({ meta: [{ title: 'Users & Access | The Educators' }] }),
  component: Users,
});

const ACCESS: [string, string][] = [
  ['Super Administrator', 'Everything, including users, settings and audit log'],
  ['School Director', 'Academics, staff, leave, reports, notices'],
  ['Record Officer / Registrar', 'Admissions, student records, attendance, leave'],
  ['Teacher', 'Own classes: attendance, marks, diary, tasks, QR attendance'],
  ['Homeroom Teacher', 'Everything a teacher has, for their homeroom class'],
  ['Health Officer', 'Health records and playground safety'],
  ['Report Officer', 'Reports and KPIs'],
  ['EMIS Officer', 'EMIS sync and statistics'],
  ['Accountant', 'Fees, payroll, expenses, shop'],
  ['Parent', "Children's attendance, grades, tasks, fees, messages and leave"],
  ['Student', 'Own profile, tasks, project, grades, exams, attendance'],
];

function Users() {
  const [offset, setOffset] = useState(0);
  const [q, setQ] = useState('');
  const { data } = useQuery({ queryKey: ['users', offset], queryFn: () => listAppUsers({ data: { offset } }) });
  const rows = useMemo(() => (data?.users ?? []).filter(u => `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
  return (
    <div className="space-y-4">
      <PageHeader title="Users & Access" icon={ShieldCheck} />
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel title={`Signed-in users${data ? ` (${data.total})` : ''}`}>
          <Input className="mb-3 max-w-xs" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
          {!data ? <Skeleton className="h-64" /> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2">Name</th><th>Email</th><th>Role</th></tr></thead>
              <tbody>{rows.map(u => <tr key={u.id} className="border-b last:border-0"><td className="py-2">{u.name || '—'}</td><td>{u.email}</td><td>{ROLE_LABEL[u.role] ?? u.role}{u.detail && <span className="block text-xs text-muted-foreground">{u.detail}</span>}</td></tr>)}</tbody>
            </table>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - 100))}>Previous</Button>
            <Button size="sm" variant="outline" disabled={!data?.hasMore} onClick={() => setOffset(o => o + 100)}>Next</Button>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title="How access is given">
            <ul className="space-y-2 p-1 text-sm">
              <li><b>Staff:</b> add them in <Link to="/staff" className="text-primary underline">Staff Management</Link> with their email and role.</li>
              <li><b>Students:</b> set "Student portal email" on the student record.</li>
              <li><b>Parents:</b> set "Parent portal email" on each child's record.</li>
              <li>Everyone signs in with a one-time code sent to that email — no passwords to reset. Deactivating a staff member or removing the email removes access immediately.</li>
            </ul>
          </Panel>
          <Panel title="Roles & permissions">
            <div className="space-y-1.5 p-1 text-sm">{ACCESS.map(([r, d]) => <div key={r}><b>{r}</b><div className="text-xs text-muted-foreground">{d}</div></div>)}</div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
