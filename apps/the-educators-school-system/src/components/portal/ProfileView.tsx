import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Avatar } from '../kit';
import { Card, PortalTitle } from '../StudentShell';
import { getPortalProfile } from '../../lib/portal.functions';
import { dateLabel } from '../../lib/util';

export const profileQuery = (childId?: string) => queryOptions({ queryKey: ['portal', 'profile', childId ?? 'me'], queryFn: () => getPortalProfile({ data: { childId } }) });

function Item({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-muted/60 px-3 py-2"><div className="text-[11px] text-muted-foreground">{label}</div><div className="truncate text-sm font-semibold">{value || '—'}</div></div>;
}

export function ProfileView({ childId, title = 'My Profile' }: { childId?: string; title?: string }) {
  const { data: p } = useSuspenseQuery(profileQuery(childId));
  return (
    <div className="mx-auto max-w-6xl">
      <PortalTitle title={title} />
      <Card className="p-6">
        <div className="flex items-center gap-5 border-b pb-6">
          <Avatar name={p.name} photo={p.photo} className="h-20 w-20 text-xl ring-4 ring-muted" />
          <div>
            <div className="text-lg font-bold">{p.name}</div>
            <div className="text-sm text-primary">{[p.className && `Class ${p.className}`, p.sectionName].filter(Boolean).join(' — ') || p.department}</div>
            <div className="text-xs text-muted-foreground">Admission No: <b>{p.admissionNumber}</b></div>
          </div>
        </div>
        <h2 className="mb-3 mt-6 text-sm font-semibold uppercase tracking-wider">Account</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Item label="Full name" value={p.name} /><Item label="Admission number" value={String(p.admissionNumber)} /><Item label="Email" value={p.email} /><Item label="Class" value={p.className} />
          <Item label="Section" value={p.sectionName} /><Item label="Group" value={p.groupName} /><Item label="Status" value={p.status} /><Item label="Joined" value={dateLabel(p.admissionDate)} />
        </div>
        <h2 className="mb-3 mt-6 border-t pt-6 text-sm font-semibold uppercase tracking-wider">Additional information</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Item label="Gender" value={p.gender} /><Item label="Date of birth" value={dateLabel(p.dateOfBirth)} /><Item label="Guardian" value={p.guardianName} /><Item label="Guardian phone" value={p.guardianPhone} />
        </div>
        <h2 className="mb-3 mt-6 border-t pt-6 text-sm font-semibold uppercase tracking-wider">Exam results</h2>
        {p.results.length === 0 ? <p className="text-sm text-muted-foreground">No exam results published yet.</p> : (
          <div className="grid gap-4 md:grid-cols-2">
            {p.results.map(r => {
              const got = r.subjects.reduce((s, x) => s + x.marks, 0), of = r.subjects.reduce((s, x) => s + x.outOf, 0);
              return (
                <div key={r.exam} className="rounded-lg border">
                  <div className="flex justify-between border-b px-3 py-2 text-sm font-semibold"><span>{r.exam}</span><span>{of ? Math.round((got / of) * 100) : 0}%</span></div>
                  {r.subjects.map(x => <div key={x.subject} className="flex justify-between px-3 py-1.5 text-sm"><span>{x.subject}</span><span className="tabular-nums">{x.marks} / {x.outOf}</span></div>)}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
