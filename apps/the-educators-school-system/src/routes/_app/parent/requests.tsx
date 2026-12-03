import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { StatusBadge } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { useChild } from '../../../components/ParentShell';
import { listParentRequests, requestChildLeave, sendParentMessage } from '../../../lib/parent.functions';
import { dateLabel, toIso } from '../../../lib/util';

export const Route = createFileRoute('/_app/parent/requests')({
  head: () => ({ meta: [{ title: 'Messages & Leave | Parent Portal' }] }),
  component: Requests,
});

function Requests() {
  const { childId, child } = useChild();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['parent', 'requests'], queryFn: () => listParentRequests() });
  const [subject, setSubject] = useState(''); const [message, setMessage] = useState('');
  const [reason, setReason] = useState(''); const [from, setFrom] = useState<Date>(); const [to, setTo] = useState<Date>();
  const refresh = () => qc.invalidateQueries({ queryKey: ['parent', 'requests'] });
  const send = useMutation({ mutationFn: () => sendParentMessage({ data: { childId: childId!, subject, message } }), onSuccess: async () => { await refresh(); setSubject(''); setMessage(''); toast.success('Message sent to the school'); }, onError: e => toast.error(e.message) });
  const leave = useMutation({ mutationFn: () => requestChildLeave({ data: { childId: childId!, reason, from: toIso(from!), to: toIso(to!) } }), onSuccess: async () => { await refresh(); setReason(''); setFrom(undefined); setTo(undefined); toast.success('Leave request sent'); }, onError: e => toast.error(e.message) });
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PortalTitle eyebrow="Contact the school" icon={MessageSquare} title="Messages & Leave" sub={`About ${child?.name ?? 'your child'}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-semibold">Send a message or complaint</h2>
          <div className="space-y-1"><Label>Subject</Label><Input value={subject} onChange={e => setSubject(e.target.value)} /></div>
          <div className="space-y-1"><Label>Message</Label><Textarea rows={4} value={message} onChange={e => setMessage(e.target.value)} /></div>
          <Button disabled={subject.length < 3 || message.length < 5 || send.isPending} onClick={() => send.mutate()}>Send message</Button>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-semibold">Request leave</h2>
          <div className="space-y-1"><Label>Reason</Label><Input value={reason} onChange={e => setReason(e.target.value)} placeholder="Medical appointment" /></div>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-1"><Label>From</Label><DatePicker value={from} onChange={setFrom} /></div><div className="space-y-1"><Label>To</Label><DatePicker value={to} onChange={setTo} /></div></div>
          <Button disabled={reason.length < 3 || !from || !to || leave.isPending} onClick={() => leave.mutate()}>Send request</Button>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-2 font-semibold">My messages</h2>{(data?.messages ?? []).length === 0 ? <p className="text-sm text-muted-foreground">None yet.</p> : data!.messages.map(m => (
          <div key={m.id} className="border-b py-2 last:border-0"><div className="flex justify-between gap-2 text-sm font-medium">{m.subject}<StatusBadge status={m.status} /></div><div className="text-xs text-muted-foreground">{m.child}</div>{m.response && <div className="mt-1 rounded bg-muted p-2 text-sm">School: {m.response}</div>}</div>
        ))}</Card>
        <Card><h2 className="mb-2 font-semibold">Leave requests</h2>{(data?.leave ?? []).length === 0 ? <p className="text-sm text-muted-foreground">None yet.</p> : data!.leave.map(l => (
          <div key={l.id} className="flex justify-between gap-2 border-b py-2 text-sm last:border-0"><div><div className="font-medium">{l.reason}</div><div className="text-xs text-muted-foreground">{l.child} · {dateLabel(l.from)} – {dateLabel(l.to)}</div></div><StatusBadge status={l.status} /></div>
        ))}</Card>
      </div>
    </div>
  );
}
