import { useCallback, useEffect, useRef, useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { CalendarCheck, CheckCircle2, Clock, Link2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { QrScanner } from '../../../components/portal/QrScanner';
import { checkInAttendance, getPortalAttendance } from '../../../lib/portal.functions';
import { MonthCalendar } from '../../../components/portal/MonthCalendar';

const q = queryOptions({ queryKey: ['portal', 'attendance'], queryFn: () => getPortalAttendance({ data: {} }) });

export const Route = createFileRoute('/_app/portal/attendance')({
  head: () => ({ meta: [{ title: 'My Attendance | Student Portal' }] }),
  validateSearch: z.object({ s: z.string().optional(), c: z.string().optional() }),
  loader: ({ context }) => context.queryClient.query(q),
  component: Attendance,
});

const parse = (text: string) => { try { const u = new URL(text); const s = u.searchParams.get('s'), c = u.searchParams.get('c'); return s && c ? { session: s, code: c } : null; } catch { return null; } };

function Attendance() {
  const { data } = useSuspenseQuery(q);
  const search = Route.useSearch();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [link, setLink] = useState('');
  const check = useMutation({
    mutationFn: (v: { session: string; code: string }) => checkInAttendance({ data: v }),
    onSuccess: async r => { toast.success(r.already ? `Already checked in (${r.status})` : `Checked in — ${r.status}`); setLink(''); await qc.invalidateQueries({ queryKey: ['portal'] }); },
    onError: e => toast.error(e.message),
  });
  const done = useRef(false);
  useEffect(() => {
    if (search.s && search.c && !done.current) { done.current = true; check.mutate({ session: search.s, code: search.c }); nav({ to: '/portal/attendance', search: {}, replace: true }); }
  }, [search.s, search.c]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScan = useCallback((t: string) => { const v = parse(t); if (v) check.mutate(v); else toast.error('That is not an attendance code'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tiles = [
    { label: 'Present', v: data.present, icon: CheckCircle2 }, { label: 'Late', v: data.late, icon: Clock }, { label: 'Absent', v: data.absent, icon: XCircle },
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PortalTitle eyebrow="Student attendance" icon={CalendarCheck} title="My Attendance" sub="Scan your teacher's live QR code and review your attendance calendar." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(t => <Card key={t.label} className="flex items-start justify-between"><div><div className="text-xs text-muted-foreground">{t.label}</div><div className="text-2xl font-bold">{t.v}</div></div><t.icon className="h-5 w-5" /></Card>)}
        <div className="rounded-xl bg-foreground p-4 text-background shadow-sm"><div className="text-xs opacity-70">Attendance rate</div><div className="text-2xl font-bold">{data.rate}%</div><div className="text-xs opacity-70">{data.total} recorded days</div></div>
      </div>
      <Card className="grid gap-6 p-5 lg:grid-cols-[1.6fr_1fr]">
        <div><h2 className="font-semibold">Scan attendance QR</h2><p className="mb-3 text-sm text-muted-foreground">The teacher's code refreshes every 15 seconds — keep your camera pointed at it until it checks you in.</p><QrScanner onScan={onScan} /></div>
        <div>
          <h2 className="font-semibold">Manual link entry</h2><p className="mb-3 text-sm text-muted-foreground">Paste the attendance link your teacher shared to check in.</p>
          <Input value={link} onChange={e => setLink(e.target.value)} placeholder="https://…/portal/attendance?s=…&c=…" />
          <Button variant="outline" className="mt-2 w-full" disabled={!parse(link) || check.isPending} onClick={() => { const v = parse(link); if (v) check.mutate(v); }}><Link2 className="mr-1.5 h-4 w-4" />Check in with link</Button>
          <div className="mt-3 space-y-0.5 rounded-lg border bg-muted/50 p-3 text-xs text-muted-foreground"><div><b>Present:</b> within the first 15 minutes.</div><div><b>Late:</b> after 15 minutes but before the session closes.</div><div><b>Absent:</b> no valid scan before closing.</div></div>
        </div>
      </Card>
      <MonthCalendar days={data.days} />
    </div>
  );
}

