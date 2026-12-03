import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader, Panel, SimpleRows, StatusBadge } from '../../components/kit';
import { ModuleManager, lookupsQuery, moduleQuery } from '../../components/ModuleManager';
import { listOutbox, sendMessage } from '../../lib/ops.functions';
import { useRole } from '../../lib/useRole';

export const Route = createFileRoute('/_app/messages')({
  head: () => ({ meta: [{ title: 'Messaging | The Educators' }] }),
  component: Messages,
});

const CHANNELS = ['SMS', 'WhatsApp', 'Telegram', 'Email', 'App'] as const;
const AUDIENCES = ['All parents', 'Parents of a class', 'Fee defaulters', 'All staff', 'Specific numbers', 'Inquiries'] as const;
type Ch = typeof CHANNELS[number]; type Au = typeof AUDIENCES[number];

function Compose() {
  const qc = useQueryClient();
  const { data: lk } = useQuery(lookupsQuery);
  const { data: templates = [] } = useQuery(moduleQuery('templates'));
  const [f, setF] = useState({ channel: 'SMS' as Ch, audience: 'All parents' as Au, classId: '', numbers: '', subject: '', body: '' });
  const send = useMutation({
    mutationFn: () => sendMessage({ data: { ...f, classId: f.classId || undefined } }),
    onSuccess: r => { qc.invalidateQueries({ queryKey: ['outbox'] }); setF(p => ({ ...p, subject: '', body: '' })); toast.success(r.queued ? `Queued for ${r.count} recipients` : 'Posted to staff notifications'); },
    onError: e => toast.error(e.message),
  });
  const valid = f.subject.trim() && f.body.trim() && (f.audience !== 'Parents of a class' || f.classId) && (f.audience !== 'Specific numbers' || f.numbers.trim());
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel title="New message" className="lg:col-span-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Channel</Label><Select value={f.channel} onValueChange={v => setF({ ...f, channel: v as Ch })}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{CHANNELS.map(c => <SelectItem key={c} value={c}>{c === 'App' ? 'Mobile app / in-app notification' : c}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Send to</Label><Select value={f.audience} onValueChange={v => setF({ ...f, audience: v as Au })}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{AUDIENCES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select></div>
          {f.audience === 'Parents of a class' && <div className="space-y-1.5"><Label>Class</Label><Select value={f.classId || undefined} onValueChange={v => setF({ ...f, classId: v })}><SelectTrigger><SelectValue placeholder="Choose class" /></SelectTrigger>
            <SelectContent>{lk?.classes.map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent></Select></div>}
          {f.audience === 'Specific numbers' && <div className="space-y-1.5 sm:col-span-2"><Label>Numbers or emails (comma or new line)</Label><Textarea rows={2} value={f.numbers} onChange={e => setF({ ...f, numbers: e.target.value })} /></div>}
          {!!templates.length && <div className="space-y-1.5"><Label>Use template</Label><Select onValueChange={id => { const t = templates.find(x => x.id === id); if (t) setF({ ...f, subject: f.subject || String(t.templateName), body: String(t.body ?? '') }); }}>
            <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger><SelectContent>{templates.map(t => <SelectItem key={t.id} value={t.id}>{String(t.templateName)}</SelectItem>)}</SelectContent></Select></div>}
          <div className="space-y-1.5 sm:col-span-2"><Label>Subject</Label><Input value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Message</Label><Textarea rows={5} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} />
            <p className="text-xs text-muted-foreground">{f.body.length} characters{f.channel === 'SMS' && ` · ${Math.max(1, Math.ceil(f.body.length / 160))} SMS`}</p></div>
        </div>
        <Button className="mt-4" disabled={!valid || send.isPending} onClick={() => send.mutate()}>{send.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}Send</Button>
      </Panel>
      <Panel title="Delivery providers">
        <div className="space-y-2 text-sm">
          <p className="flex gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />In-app notifications go out right away. SMS, WhatsApp, Telegram and email messages are saved in the history as <b>Queued</b> until a provider is connected.</p>
          <ul className="list-disc ps-5 text-muted-foreground"><li>SMS — Twilio or Africa's Talking</li><li>WhatsApp — WhatsApp Business API</li><li>Telegram — bot token</li><li>Email — Gmail, Outlook or SMTP</li></ul>
        </div>
      </Panel>
    </div>
  );
}

function History() {
  const { data = [] } = useQuery({ queryKey: ['outbox'], queryFn: () => listOutbox() });
  const [ch, setCh] = useState('all');
  const rows = data.filter(m => ch === 'all' || m.channel === ch);
  return (
    <div className="space-y-3">
      <Select value={ch} onValueChange={setCh}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All channels</SelectItem>{CHANNELS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
      <SimpleRows head={['Sent', 'Channel', 'To', 'Recipients', 'Subject', 'Status']} empty="No messages yet."
        rows={rows.map(m => [m.sentAt ? new Date(m.sentAt).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' }) : '—', m.channel, m.audience, m.count, <span key="s" className="block max-w-xs truncate" title={m.body}>{m.subject}</span>, <StatusBadge key="b" status={m.status} />])} />
    </div>
  );
}

function Messages() {
  const { is } = useRole();
  return (
    <div className="space-y-4">
      <PageHeader title="SMS, WhatsApp, Telegram, Email & App Notifications" icon={Send} />
      <Tabs defaultValue="compose">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="compose">Send message</TabsTrigger><TabsTrigger value="history">Message history</TabsTrigger><TabsTrigger value="templates">Templates</TabsTrigger></TabsList>
        <TabsContent value="compose"><Compose /></TabsContent>
        <TabsContent value="history"><History /></TabsContent>
        <TabsContent value="templates"><ModuleManager module="templates" canEdit={is('Super Admin', 'School Director')} /></TabsContent>
      </Tabs>
    </div>
  );
}
