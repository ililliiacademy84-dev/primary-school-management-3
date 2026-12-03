import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Switch } from '@project/components/ui/switch';
import { Textarea } from '@project/components/ui/textarea';
import { DatePicker } from '@project/components/ui/date-picker';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { saveModule } from '../lib/records.functions';
import { MODULES, type FieldDef, type ModuleKey, type Row } from '../lib/modules';
import { fromIso, toIso } from '../lib/util';
import { lookupsQuery } from './ModuleManager';

type V = string | number | boolean | null;
const localDt = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '' : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function FieldInput({ f, value, onChange }: { f: FieldDef; value: V; onChange: (v: V) => void }) {
  const { data: lk } = useQuery(lookupsQuery);
  const { upload, isUploading } = useUpload();
  const s = value === null || value === undefined ? '' : String(value);
  switch (f.type) {
    case 'long': return <Textarea rows={4} value={s} onChange={e => onChange(e.target.value)} />;
    case 'date': return <DatePicker value={fromIso(s)} onChange={d => onChange(d ? toIso(d) : null)} />;
    case 'number': case 'money': return <Input type="number" min={0} value={s} onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))} />;
    case 'bool': return <div className="flex h-9 items-center"><Switch checked={value === true} onCheckedChange={c => onChange(c)} /></div>;
    case 'datetime': return <Input type="datetime-local" value={s ? localDt(s) : ''} onChange={e => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} />;
    case 'time': return <Input type="time" value={s} onChange={e => onChange(e.target.value)} />;
    case 'select': case 'link': {
      const opts = f.type === 'select' ? (f.options ?? []).map(o => ({ id: o, label: o })) : lk?.[f.to!] ?? [];
      return (
        <Select value={s || undefined} onValueChange={onChange}>
          <SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger>
          <SelectContent className="max-h-72">{opts.filter(o => o.id).map(o => <SelectItem key={o.id} value={o.id}>{o.label || '—'}</SelectItem>)}</SelectContent>
        </Select>
      );
    }
    case 'file': return (
      <div className="space-y-1">
        <Input type="file" disabled={isUploading} onChange={async e => {
          const file = e.target.files?.[0]; if (!file) return;
          try { onChange((await upload(file)).url); } catch { toast.error('Upload failed'); }
        }} />
        {isUploading && <p className="text-xs text-muted-foreground">Uploading…</p>}
        {s && !isUploading && <a href={s} target="_blank" rel="noreferrer" className="text-xs text-primary">Current file</a>}
      </div>
    );
    default: return <Input type={f.type === 'email' ? 'email' : f.type === 'url' ? 'url' : f.type === 'phone' ? 'tel' : 'text'} value={s} onChange={e => onChange(e.target.value)} />;
  }
}

export function RecordDialog({ module, initial, onClose }: { module: ModuleKey; initial: Partial<Row>; onClose: () => void }) {
  const m = MODULES[module];
  const fields = m.fields as FieldDef[];
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, V>>(() => Object.fromEntries(fields.map(f => [f.key, initial[f.key] ?? null])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: () => saveModule({ data: { module, id: initial.id, values } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['module', module] }); qc.invalidateQueries({ queryKey: ['lookups'] }); toast.success('Saved'); onClose(); },
    onError: e => toast.error(e.message),
  });
  const submit = () => {
    const errs = Object.fromEntries(fields.filter(f => f.required && (values[f.key] === null || values[f.key] === '')).map(f => [f.key, 'Required']));
    setErrors(errs);
    if (!Object.keys(errs).length) save.mutate();
  };
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{initial.id ? 'Edit' : 'Add'} {m.singular}</DialogTitle></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(f => (
            <div key={f.key} className={f.type === 'long' ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
              <Label>{f.label}{f.required && ' *'}</Label>
              <FieldInput f={f} value={values[f.key]} onChange={v => setValues(p => ({ ...p, [f.key]: v }))} />
              {errors[f.key] && <p className="text-xs text-destructive">{errors[f.key]}</p>}
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={save.isPending}>{save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
