import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Ban, CheckCircle2, Clock, Lock, ShieldEllipsis, UserCog } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Badge } from '@project/components/ui/badge';
import { Checkbox } from '@project/components/ui/checkbox';
import { Textarea } from '@project/components/ui/textarea';
import { Skeleton } from '@project/components/ui/skeleton';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { PageHeader, Panel } from '../../components/kit';
import { listControlAccounts, setAccountStatus, setStaffRoleAccess } from '../../lib/users.functions';
import { ROLES, ROLE_LABEL } from '../../lib/util';

const accountsQuery = queryOptions({ queryKey: ['accountControls'], queryFn: () => listControlAccounts() });

export const Route = createFileRoute('/_app/control-center')({
  head: () => ({ meta: [{ title: 'Control Center | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(accountsQuery),
  pendingComponent: () => <Skeleton className="h-96" />,
  component: ControlCenter,
});

type Status = 'Active' | 'Disabled' | 'Suspended' | 'Locked';
const STATUS_STYLE: Record<string, string> = {
  Active: 'bg-emerald-100 text-emerald-800', Disabled: 'bg-zinc-200 text-zinc-800', Suspended: 'bg-amber-100 text-amber-800', Locked: 'bg-red-100 text-red-800',
};
const PAGE = 25;

function ControlCenter() {
  const { data } = useSuspenseQuery(accountsQuery);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [action, setAction] = useState<{ status: Status; emails: string[] } | null>(null);

  const rows = useMemo(() => data.filter(a =>
    (type === 'all' || a.type === type) && (status === 'all' || a.status === status) &&
    `${a.name} ${a.email} ${a.role}`.toLowerCase().includes(q.toLowerCase())), [data, q, type, status]);
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const count = (s: string) => data.filter(a => a.status === s).length;
  const toggle = (e: string) => setSel(p => { const n = new Set(p); n.has(e) ? n.delete(e) : n.add(e); return n; });

  return (
    <div className="space-y-4">
      <PageHeader title="Control Center" icon={ShieldEllipsis} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Accounts" value={data.length} icon={UserCog} />
        <Stat label="Active" value={count('Active')} icon={CheckCircle2} />
        <Stat label="Suspended" value={count('Suspended')} icon={Clock} />
        <Stat label="Disabled" value={count('Disabled')} icon={Ban} />
        <Stat label="Locked" value={count('Locked')} icon={Lock} />
      </div>
      <Panel title="All accounts">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Input className="max-w-xs" placeholder="Search name, email, role…" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} />
          <Filter value={type} onChange={v => { setType(v); setPage(0); }} items={['Staff', 'Student', 'Parent', 'No role']} all="All types" />
          <Filter value={status} onChange={v => { setStatus(v); setPage(0); }} items={['Active', 'Suspended', 'Disabled', 'Locked']} all="All statuses" />
          {sel.size > 0 && (
            <div className="ml-auto flex flex-wrap gap-2">
              <span className="self-center text-sm text-muted-foreground">{sel.size} selected</span>
              {(['Active', 'Suspended', 'Disabled', 'Locked'] as Status[]).map(s =>
                <Button key={s} size="sm" variant={s === 'Active' ? 'default' : 'outline'} onClick={() => setAction({ status: s, emails: [...sel] })}>{s === 'Active' ? 'Enable' : s === 'Disabled' ? 'Disable' : s === 'Locked' ? 'Lock' : 'Suspend'}</Button>)}
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-muted-foreground">
              <th className="w-8 py-2"><Checkbox checked={shown.length > 0 && shown.every(a => sel.has(a.email))} onCheckedChange={c => setSel(p => { const n = new Set(p); shown.filter(a => !a.self).forEach(a => c ? n.add(a.email) : n.delete(a.email)); return n; })} /></th>
              <th>Name</th><th>Email</th><th>Type / role</th><th>Status</th><th className="text-right">Actions</th>
            </tr></thead>
            <tbody>{shown.map(a => <AccountRow key={a.email} a={a} checked={sel.has(a.email)} onCheck={() => toggle(a.email)} onAction={s => setAction({ status: s, emails: [a.email] })} />)}</tbody>
          </table>
          {rows.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No accounts match.</p>}
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>{rows.length} accounts</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={(page + 1) * PAGE >= rows.length} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      </Panel>
      {action && <StatusDialog action={action} onClose={done => { setAction(null); if (done) setSel(new Set()); }} />}
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Ban }) {
  return <div className="rounded-xl border bg-card p-4"><div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{label}</div><div className="mt-1 text-2xl font-semibold">{value}</div></div>;
}

function Filter({ value, onChange, items, all }: { value: string; onChange: (v: string) => void; items: string[]; all: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all">{all}</SelectItem>{items.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
    </Select>
  );
}

type Account = Awaited<ReturnType<typeof listControlAccounts>>[number];

function AccountRow({ a, checked, onCheck, onAction }: { a: Account; checked: boolean; onCheck: () => void; onAction: (s: Status) => void }) {
  return (
    <tr className="border-b last:border-0">
      <td className="py-2"><Checkbox disabled={a.self} checked={checked} onCheckedChange={onCheck} /></td>
      <td>{a.name || '—'}{!a.signedUp && <span className="block text-xs text-muted-foreground">Not signed in yet</span>}</td>
      <td className="break-all">{a.email}</td>
      <td><span className="text-xs text-muted-foreground">{a.type}</span><div>{a.staffId ? <RolePicker a={a} /> : ROLE_LABEL[a.role] ?? a.role}</div></td>
      <td>
        <Badge className={STATUS_STYLE[a.status] ?? ''} variant="secondary">{a.status}</Badge>
        {a.until && a.status === 'Suspended' && <span className="block text-xs text-muted-foreground">until {a.until}</span>}
        {a.reason && a.status !== 'Active' && <span className="block max-w-[200px] truncate text-xs text-muted-foreground" title={a.reason}>{a.reason}</span>}
      </td>
      <td className="text-right">
        {a.self ? <span className="text-xs text-muted-foreground">You</span> : a.status === 'Active'
          ? <div className="flex justify-end gap-1">
              <Button size="sm" variant="outline" onClick={() => onAction('Suspended')}>Suspend</Button>
              <Button size="sm" variant="outline" onClick={() => onAction('Disabled')}>Disable</Button>
              <Button size="sm" variant="outline" onClick={() => onAction('Locked')}>Lock</Button>
            </div>
          : <Button size="sm" onClick={() => onAction('Active')}>Enable</Button>}
      </td>
    </tr>
  );
}

function RolePicker({ a }: { a: Account }) {
  const qc = useQueryClient();
  const role = a.role.replace(' (inactive)', '');
  const m = useMutation({
    mutationFn: (r: string) => setStaffRoleAccess({ data: { staffId: a.staffId!, role: r } }),
    onSuccess: () => { toast.success('Role updated'); return qc.invalidateQueries({ queryKey: ['accountControls'] }); },
    onError: e => toast.error(e.message),
  });
  return (
    <Select value={m.isPending ? m.variables : role} onValueChange={r => m.mutate(r)} disabled={a.self}>
      <SelectTrigger className="h-7 w-44 text-xs"><SelectValue /></SelectTrigger>
      <SelectContent>{ROLES.map(r => <SelectItem key={r} value={r}>{ROLE_LABEL[r] ?? r}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function StatusDialog({ action, onClose }: { action: { status: Status; emails: string[] }; onClose: (done: boolean) => void }) {
  const qc = useQueryClient();
  const [until, setUntil] = useState<Date | undefined>();
  const [reason, setReason] = useState('');
  const m = useMutation({
    mutationFn: () => setAccountStatus({ data: { emails: action.emails, status: action.status, until: until ? until.toISOString().slice(0, 10) : null, reason } }),
    onSuccess: async r => { toast.success(`${r.count} account(s) set to ${action.status}`); await qc.invalidateQueries({ queryKey: ['accountControls'] }); onClose(true); },
    onError: e => toast.error(e.message),
  });
  const verb = action.status === 'Active' ? 'Enable' : action.status === 'Disabled' ? 'Disable' : action.status === 'Locked' ? 'Lock' : 'Suspend';
  return (
    <Dialog open onOpenChange={o => !o && onClose(false)}>
      <DialogContent>
        <DialogHeader><DialogTitle>{verb} {action.emails.length === 1 ? action.emails[0] : `${action.emails.length} accounts`}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">
          {action.status === 'Active' ? 'They can sign in and use the system again.' : action.status === 'Suspended' ? 'They are blocked until the date below, then access returns automatically.' : action.status === 'Locked' ? 'Blocked for security reasons until an administrator unlocks the account.' : 'Blocked until an administrator enables the account again.'}
        </p>
        {action.status === 'Suspended' && <div><label className="text-sm font-medium">Suspended until</label><DatePicker value={until} onChange={setUntil} /></div>}
        {action.status !== 'Active' && <div><label className="text-sm font-medium">Reason (shown to the user)</label><Textarea value={reason} onChange={e => setReason(e.target.value)} /></div>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)}>Cancel</Button>
          <Button disabled={m.isPending || (action.status === 'Suspended' && !until)} onClick={() => m.mutate()}>{m.isPending ? 'Saving…' : verb}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
