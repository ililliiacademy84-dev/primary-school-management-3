import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bell, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Checkbox } from '@project/components/ui/checkbox';
import { cn } from '@project/components/lib/utils';
import { PageHeader, Panel } from '../../components/kit';
import { notificationsQuery } from '../../components/AppShell';
import { markNotificationsRead, postAnnouncement } from '../../lib/notifications.functions';
import { meQuery } from '../../lib/queries';
import { ROLES } from '../../lib/util';

export const Route = createFileRoute('/_app/notifications')({
  head: () => ({ meta: [{ title: 'Notifications | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(notificationsQuery),
  component: NotificationsPage,
});

const CATS = ['All', 'Registration', 'Attendance', 'Health', 'Playground', 'Announcement'];

function NotificationsPage() {
  const { t } = useTranslation();
  const { data } = useSuspenseQuery(notificationsQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const [cat, setCat] = useState('All');
  const qc = useQueryClient();
  const mark = useMutation({ mutationFn: (ids: string[]) => markNotificationsRead({ data: { ids } }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }), onError: e => toast.error(e.message) });
  const list = data.filter(n => cat === 'All' || n.category === cat);
  const unread = list.filter(n => !n.read).map(n => n.id);
  const lead = me.staff?.role === 'Super Admin' || me.staff?.role === 'School Director';
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <PageHeader title={t('nav.notifications')} icon={Bell}>{unread.length > 0 && <Button variant="outline" onClick={() => mark.mutate(unread.slice(0, 100))}>{t('common.markAllRead')}</Button>}</PageHeader>
        <div className="mb-3 flex flex-wrap gap-2">{CATS.map(c => <Button key={c} size="sm" variant={cat === c ? 'default' : 'outline'} onClick={() => setCat(c)}>{c === 'All' ? t('common.all') : c}</Button>)}</div>
        <div className="divide-y rounded-lg border bg-card shadow-sm">
          {list.length === 0 && <p className="p-6 text-sm text-muted-foreground">{t('common.none')}</p>}
          {list.map(n => (
            <div key={n.id} className={cn('flex items-start gap-3 px-4 py-3', !n.read && 'bg-primary/5')}>
              <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-primary')} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{n.title}</span><span className="rounded bg-muted px-1.5 text-[11px]">{n.category}</span></div>
                <div className="text-sm text-muted-foreground">{n.message}</div>
                <div className="mt-1 text-xs text-muted-foreground">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}{n.link && <> · <Link to={n.link.split('#')[0] as '/'} className="text-primary">Open</Link></>}</div>
              </div>
              {!n.read && <Button size="sm" variant="ghost" onClick={() => mark.mutate([n.id])}>{t('common.markRead')}</Button>}
            </div>
          ))}
        </div>
      </div>
      {lead && <Announce />}
    </div>
  );
}

function Announce() {
  const [v, setV] = useState({ title: '', message: '', roles: [...ROLES] as string[] });
  const qc = useQueryClient();
  const send = useMutation({ mutationFn: () => postAnnouncement({ data: v }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['notifications'] }); toast.success('Announcement sent'); setV({ ...v, title: '', message: '' }); }, onError: e => toast.error(e.message) });
  return (
    <Panel title="Send an announcement" className="h-fit">
      <div className="space-y-3 p-4">
        <Input placeholder="Title" value={v.title} onChange={e => setV({ ...v, title: e.target.value })} />
        <Textarea rows={4} placeholder="Message" value={v.message} onChange={e => setV({ ...v, message: e.target.value })} />
        <div className="grid grid-cols-2 gap-2 text-sm">{ROLES.map(r => (
          <label key={r} className="flex items-center gap-2"><Checkbox checked={v.roles.includes(r)} onCheckedChange={c => setV({ ...v, roles: c ? [...v.roles, r] : v.roles.filter(x => x !== r) })} />{r}</label>
        ))}</div>
        <Button className="w-full" disabled={v.title.length < 3 || v.message.length < 3 || !v.roles.length || send.isPending} onClick={() => send.mutate()}><Send className="me-1.5 h-4 w-4" />Send</Button>
      </div>
    </Panel>
  );
}
