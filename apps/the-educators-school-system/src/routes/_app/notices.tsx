import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { Empty, PageHeader } from '../../components/kit';
import { deleteNotice, listNotices, saveNotice } from '../../lib/school.functions';
import { meQuery, structureQuery } from '../../lib/queries';
import { dateLabel, fromIso, toIso } from '../../lib/util';

const noticesQuery = queryOptions({ queryKey: ['notices'], queryFn: () => listNotices() });
type Notice = Awaited<ReturnType<typeof listNotices>>[number];

export const Route = createFileRoute('/_app/notices')({
  head: () => ({ meta: [{ title: 'Noticeboard | The Educators' }] }),
  loader: ({ context }) => Promise.all([context.queryClient.query(noticesQuery), context.queryClient.query(structureQuery)]),
  component: Notices,
});

function Notices() {
  const { data } = useSuspenseQuery(noticesQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const admin = me.staff?.role === 'Super Admin';
  const [edit, setEdit] = useState<Partial<Notice> | null>(null);
  const [del, setDel] = useState<Notice | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({ mutationFn: (id: string) => deleteNotice({ data: { id } }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['notices'] }); setDel(null); }, onError: e => toast.error(e.message) });
  const visible = admin ? data : data.filter(n => !n.expired);
  const aud = (n: Notice) => n.audience === 'Class' ? `Class ${st.classes.find(c => c.id === n.classId)?.name ?? ''}` : n.audience;
  return (
    <div>
      <PageHeader title="School Noticeboard" icon={Megaphone}>{admin && <Button onClick={() => setEdit({ audience: 'Everyone' })}><Plus className="mr-1.5 h-4 w-4" />Post Notice</Button>}</PageHeader>
      {visible.length === 0 ? <Empty text="No notices." /> : (
        <div className="space-y-3">
          {visible.map(n => (
            <div key={n.id} className={`rounded-lg border-l-4 bg-card p-4 shadow-sm ${n.expired ? 'border-l-tile-gray opacity-60' : 'border-l-tile-orange'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">{n.title}</div>
                  <div className="text-xs text-muted-foreground">{aud(n)} · posted {dateLabel(n.postedAt)}{n.expiresOn && ` · ${n.expired ? 'expired' : 'until'} ${dateLabel(n.expiresOn)}`}</div>
                  {n.body && <p className="mt-2 whitespace-pre-line text-sm">{n.body}</p>}
                </div>
                {admin && <div className="flex shrink-0"><Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEdit(n)}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => setDel(n)}><Trash2 className="h-4 w-4" /></Button></div>}
              </div>
            </div>
          ))}
        </div>
      )}
      {edit && <NoticeDialog initial={edit} onClose={() => setEdit(null)} />}
      <ConfirmDelete open={!!del} title="Delete notice?" description={del?.title ?? ''} pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </div>
  );
}

function NoticeDialog({ initial, onClose }: { initial: Partial<Notice>; onClose: () => void }) {
  const { data: st } = useSuspenseQuery(structureQuery);
  const [v, setV] = useState({ title: initial.title ?? '', body: initial.body ?? '', audience: initial.audience ?? 'Everyone', classId: initial.classId ?? null, expiresOn: initial.expiresOn?.slice(0, 10) ?? null });
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveNotice({ data: { id: initial.id, ...v } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['notices'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.success('Notice posted'); onClose(); }, onError: e => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{initial.id ? 'Edit notice' : 'Post notice'}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Title</Label><Input value={v.title} onChange={e => setV({ ...v, title: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Details</Label><Textarea rows={4} value={v.body} onChange={e => setV({ ...v, body: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Audience</Label><Select value={v.audience} onValueChange={a => setV({ ...v, audience: a as 'Everyone' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['Everyone', 'Staff Only', 'Class'].map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select></div>
            {v.audience === 'Class' && <div className="space-y-1.5"><Label>Class</Label><Select value={v.classId ?? undefined} onValueChange={c => setV({ ...v, classId: c })}><SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger><SelectContent>{st.classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>}
            <div className="space-y-1.5"><Label>Show until</Label><DatePicker value={fromIso(v.expiresOn)} onChange={d => setV({ ...v, expiresOn: d ? toIso(d) : null })} /></div>
          </div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={v.title.trim().length < 2 || (v.audience === 'Class' && !v.classId) || save.isPending} onClick={() => save.mutate()}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
