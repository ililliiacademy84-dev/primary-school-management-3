import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Panel, StatusBadge } from '../kit';
import { lookupsQuery } from '../ModuleManager';
import { closeAttendanceSession, getSessionCode, listAttendanceSessions, startAttendanceSession } from '../../lib/coursework.functions';
import { dateLabel } from '../../lib/util';

export function QrAttendance() {
  const qc = useQueryClient();
  const { data: lk } = useQuery(lookupsQuery);
  const { data: sessions = [] } = useQuery({ queryKey: ['attendanceSessions'], queryFn: () => listAttendanceSessions() });
  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(60);
  const [active, setActive] = useState<string | null>(null);
  const start = useMutation({
    mutationFn: () => startAttendanceSession({ data: { classId, title, minutes } }),
    onSuccess: async r => { setActive(r.id); await qc.invalidateQueries({ queryKey: ['attendanceSessions'] }); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-4">
        <Panel title="Start a QR session">
          <div className="space-y-3 p-1">
            <div className="space-y-1"><Label>Class</Label><Select value={classId} onValueChange={setClassId}><SelectTrigger><SelectValue placeholder="Choose class" /></SelectTrigger><SelectContent>{(lk?.classes ?? []).map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1"><Label>Session title</Label><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Morning lesson" /></div>
            <div className="space-y-1"><Label>Open for (minutes)</Label><Input type="number" min={5} max={480} value={minutes} onChange={e => setMinutes(Number(e.target.value) || 60)} /></div>
            <Button className="w-full" disabled={!classId || start.isPending} onClick={() => start.mutate()}><QrCode className="mr-1.5 h-4 w-4" />Start session</Button>
          </div>
        </Panel>
        <Panel title="Recent sessions">
          {sessions.length === 0 ? <p className="p-2 text-sm text-muted-foreground">None yet.</p> : sessions.slice(0, 10).map(s => (
            <button key={s.id} onClick={() => setActive(s.id)} className="flex w-full items-center justify-between border-b px-2 py-2 text-left text-sm last:border-0 hover:bg-muted">
              <span>{s.title} · {s.className} · {dateLabel(s.date)}</span><StatusBadge status={s.open ? 'Active' : 'Closed'} />
            </button>
          ))}
        </Panel>
      </div>
      {active ? <LiveCode id={active} /> : <div className="flex items-center justify-center rounded-lg border-2 border-dashed p-10 text-sm text-muted-foreground">Start or open a session to show its QR code.</div>}
    </div>
  );
}

function LiveCode({ id }: { id: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['sessionCode', id], queryFn: () => getSessionCode({ data: { id } }), refetchInterval: 5000 });
  const close = useMutation({
    mutationFn: () => closeAttendanceSession({ data: { id } }),
    onSuccess: async r => { toast.success(`Session closed — ${r.absent} marked absent`); await qc.invalidateQueries({ queryKey: ['attendanceSessions'] }); await qc.invalidateQueries({ queryKey: ['sessionCode', id] }); },
    onError: e => toast.error(e.message),
  });
  if (!data) return <div className="rounded-lg border p-10 text-center text-sm">Loading…</div>;
  const url = `${window.location.origin}/portal/attendance?s=${id}&c=${data.code}`;
  return (
    <Panel title={data.title}>
      <div className="flex flex-col items-center gap-3 p-4">
        {data.open ? <QRCodeSVG value={url} size={280} className="rounded-lg bg-white p-3" /> : <p className="py-16 text-sm text-muted-foreground">This session is closed.</p>}
        <div className="text-sm"><b>{data.checkedIn}</b> checked in today{data.open && ' · code refreshes every 15 s'}</div>
        {data.open && <div className="flex gap-2">
          <Button variant="outline" onClick={() => { navigator.clipboard.writeText(url); toast.success('Link copied (valid ~30 s)'); }}><Copy className="mr-1.5 h-4 w-4" />Copy link</Button>
          <Button variant="destructive" disabled={close.isPending} onClick={() => close.mutate()}>Close & mark absentees</Button>
        </div>}
      </div>
    </Panel>
  );
}
