import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { Input } from '@project/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { listGroupMembers, setGroupMembers } from '../../lib/coursework.functions';

export function GroupMembers({ groupId, name, onClose }: { groupId: string; name: string; onClose: () => void }) {
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ['students', 'groups'], queryFn: () => listGroupMembers() });
  const initial = useMemo(() => new Set(data.filter(s => s.groupId === groupId).map(s => s.id)), [data, groupId]);
  const [sel, setSel] = useState<Set<string> | null>(null);
  const cur = sel ?? initial;
  const [q, setQ] = useState('');
  const save = useMutation({
    mutationFn: () => setGroupMembers({ data: { groupId, add: [...cur].filter(id => !initial.has(id)), remove: [...initial].filter(id => !cur.has(id)) } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['students'] }); toast.success('Members saved'); onClose(); },
    onError: e => toast.error(e.message),
  });
  const list = data.filter(s => `${s.name} ${s.className} ${s.admissionNumber}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Members of {name}</DialogTitle></DialogHeader>
        <Input placeholder="Search students…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {list.map(s => (
            <label key={s.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
              <Checkbox checked={cur.has(s.id)} onCheckedChange={v => { const n = new Set(cur); if (v) n.add(s.id); else n.delete(s.id); setSel(n); }} />
              {s.name}<span className="ms-auto text-xs text-muted-foreground">{s.className} {s.section}{s.groupId && s.groupId !== groupId ? ' · in another group' : ''}</span>
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{cur.size} selected</span><Button disabled={save.isPending} onClick={() => save.mutate()}>Save members</Button></div>
      </DialogContent>
    </Dialog>
  );
}
