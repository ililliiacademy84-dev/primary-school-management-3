import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { BookOpen, Pencil, Plus, School, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { Empty, PageHeader } from '../../components/kit';
import { deleteClass, deleteSection, deleteSubject, saveClass, saveSection, saveSubject } from '../../lib/school.functions';
import { structureQuery } from '../../lib/queries';
import { LEVELS, money } from '../../lib/util';

export const Route = createFileRoute('/_app/classes')({
  head: () => ({ meta: [{ title: 'Classes & Subjects | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: Classes,
});

type Edit =
  | { kind: 'class'; id?: string; name: string; order: number; monthlyFee: number; level: string }
  | { kind: 'section' | 'subject'; id?: string; classId: string; name: string; teacherId: string | null; capacity?: number; classroom?: string };
type Del = { kind: 'class' | 'section' | 'subject'; id: string; name: string };

function Classes() {
  const { data } = useSuspenseQuery(structureQuery);
  const [selected, setSelected] = useState(data.classes[0]?.id ?? '');
  const [edit, setEdit] = useState<Edit | null>(null);
  const [del, setDel] = useState<Del | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (d: Del) => (d.kind === 'class' ? deleteClass : d.kind === 'section' ? deleteSection : deleteSubject)({ data: { id: d.id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['structure'] }); setDel(null); toast.success('Deleted'); },
    onError: e => { toast.error(e.message); setDel(null); },
  });
  const teacher = (id: string | null) => data.staff.find(s => s.id === id)?.name ?? 'Not assigned';
  const cls = data.classes.find(c => c.id === selected);
  const subjects = data.subjects.filter(s => s.classId === selected);
  return (
    <div>
      <PageHeader title="Classes, Sections & Subjects" icon={School}>
        <Button onClick={() => setEdit({ kind: 'class', name: '', order: data.classes.length + 1, monthlyFee: 0, level: 'Grades 1-4' })}><Plus className="mr-1.5 h-4 w-4" />Add Class</Button>
      </PageHeader>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {data.classes.length === 0 && <Empty text="No classes yet. Add Class One to begin." />}
          {data.classes.map(c => {
            const secs = data.sections.filter(s => s.classId === c.id);
            return (
              <div key={c.id} onClick={() => setSelected(c.id)} className={cn('cursor-pointer rounded-lg border bg-card p-4 shadow-sm transition-colors', selected === c.id && 'border-primary ring-1 ring-primary')}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold">Class {c.name}</div>
                    <div className="text-sm text-muted-foreground">{c.level || 'No level'} · Monthly fee {money(c.monthlyFee)}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2" onClick={e => e.stopPropagation()}>
                    {secs.map(s => (
                      <button key={s.id} title={`Class teacher: ${teacher(s.teacherId)}`} onClick={() => setEdit({ kind: 'section', id: s.id, classId: c.id, name: s.name, teacherId: s.teacherId, capacity: s.capacity, classroom: s.classroom })}
                        className={cn('rounded-md px-2.5 py-1 text-xs font-medium text-white', s.capacity && s.strength >= s.capacity ? 'bg-tile-red' : 'bg-tile-blue')}>{s.name} : {s.strength}{s.capacity ? `/${s.capacity}` : ''}</button>
                    ))}
                    <button onClick={() => setEdit({ kind: 'section', classId: c.id, name: '', teacherId: null })} className="rounded-md border px-2 py-1 text-xs">+ Section</button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEdit({ kind: 'class', id: c.id, name: c.name, order: c.order, monthlyFee: c.monthlyFee, level: c.level })}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => setDel({ kind: 'class', id: c.id, name: `Class ${c.name}` })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                {secs.length > 0 && <div className="mt-2 text-xs text-muted-foreground">Class teachers: {secs.map(s => `${s.name} – ${teacher(s.teacherId)}`).join(' · ')}</div>}
              </div>
            );
          })}
        </div>
        <div className="h-fit rounded-lg border bg-card p-4 shadow-sm">
          <div className="mb-2 flex items-center gap-2 font-semibold"><BookOpen className="h-4 w-4 text-primary" />Subjects — Class {cls?.name}</div>
          {subjects.length === 0 && <p className="py-4 text-sm text-muted-foreground">No subjects yet.</p>}
          {subjects.map(s => (
            <div key={s.id} className="flex items-center justify-between border-b py-2 text-sm">
              <div><div>{s.name}</div><div className="text-xs text-muted-foreground">{teacher(s.teacherId)}</div></div>
              <div className="flex">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEdit({ kind: 'subject', id: s.id, classId: selected, name: s.name, teacherId: s.teacherId })}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDel({ kind: 'subject', id: s.id, name: s.name })}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
          {cls && <Button variant="outline" className="mt-3 w-full" onClick={() => setEdit({ kind: 'subject', classId: selected, name: '', teacherId: null })}><Plus className="mr-1.5 h-4 w-4" />Add subject</Button>}
        </div>
      </div>
      {edit && <EditDialog edit={edit} onClose={() => setEdit(null)} onDeleteSection={edit.kind === 'section' && edit.id ? () => { setDel({ kind: 'section', id: edit.id!, name: `Section ${edit.name}` }); setEdit(null); } : undefined} />}
      <ConfirmDelete open={!!del} title={`Delete ${del?.name}?`} description="Classes and sections that still have students can't be deleted." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del)} />
    </div>
  );
}

function EditDialog({ edit, onClose, onDeleteSection }: { edit: Edit; onClose: () => void; onDeleteSection?: () => void }) {
  const { data } = useSuspenseQuery(structureQuery);
  const [v, setV] = useState<Edit>(edit);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => v.kind === 'class'
      ? saveClass({ data: { id: v.id, name: v.name, order: v.order, monthlyFee: v.monthlyFee, level: v.level } })
      : v.kind === 'section'
        ? saveSection({ data: { id: v.id, classId: v.classId, name: v.name, teacherId: v.teacherId, capacity: v.capacity ?? 0, classroom: v.classroom ?? '' } })
        : saveSubject({ data: { id: v.id, classId: v.classId, name: v.name, teacherId: v.teacherId } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['structure'] }); toast.success('Saved'); onClose(); },
    onError: e => toast.error(e.message),
  });
  const teachers = data.staff.filter(s => s.active && ['Teacher', 'Super Admin', 'School Director'].includes(s.role));
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{v.id ? 'Edit' : 'Add'} {v.kind}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>Name</Label><Input value={v.name} onChange={e => setV({ ...v, name: e.target.value })} placeholder={v.kind === 'class' ? 'One' : v.kind === 'section' ? 'A' : 'Mathematics'} /></div>
          {v.kind === 'class' ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Order</Label><Input type="number" value={v.order} onChange={e => setV({ ...v, order: Number(e.target.value) })} /></div>
              <div className="space-y-1.5"><Label>Monthly fee (KES)</Label><Input type="number" min={0} value={v.monthlyFee} onChange={e => setV({ ...v, monthlyFee: Number(e.target.value) || 0 })} /></div>
              <div className="col-span-2 space-y-1.5"><Label>Educational level</Label>
                <Select value={v.level || undefined} onValueChange={x => setV({ ...v, level: x })}><SelectTrigger><SelectValue placeholder="Choose level…" /></SelectTrigger>
                  <SelectContent>{LEVELS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select></div>
            </div>
          ) : (<>
            {v.kind === 'section' && <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Capacity</Label><Input type="number" min={0} value={v.capacity ?? 0} onChange={e => setV({ ...v, capacity: Number(e.target.value) || 0 })} /></div>
              <div className="space-y-1.5"><Label>Classroom</Label><Input value={v.classroom ?? ''} onChange={e => setV({ ...v, classroom: e.target.value })} placeholder="Room 4" /></div>
            </div>}
            <div className="space-y-1.5"><Label>{v.kind === 'section' ? 'Class teacher' : 'Subject teacher'}</Label>
              <Select value={v.teacherId ?? undefined} onValueChange={x => setV({ ...v, teacherId: x })}>
                <SelectTrigger><SelectValue placeholder="Choose teacher…" /></SelectTrigger>
                <SelectContent>{teachers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </>)}
        </div>
        <DialogFooter className="gap-2">
          {onDeleteSection && <Button variant="outline" className="mr-auto text-destructive" onClick={onDeleteSection}>Delete section</Button>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!v.name.trim() || save.isPending} onClick={() => save.mutate()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
