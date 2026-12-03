import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Camera, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { Button } from '@project/components/ui/button';
import { DatePicker } from '@project/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { structureQuery } from '../lib/queries';
import { fromIso, toIso } from '../lib/util';
import type { StudentInput } from '../lib/students.functions';

const schema = z.object({
  fullName: z.string().min(2, { error: 'Enter the full name' }),
  sectionId: z.string().min(1, { error: 'Choose a class and section' }),
  guardianName: z.string().min(2, { error: "Enter the guardian's name" }),
  guardianPhone: z.string().min(7, { error: 'Enter a valid phone number' }),
});

export const emptyStudent: StudentInput = {
  fullName: '', sectionId: '', dateOfBirth: null, gender: 'Female', guardianName: '', guardianPhone: '',
  familyCode: '', address: '', photoUrl: null, feeDiscount: 0, emergencyName: '', emergencyPhone: '', academicYear: '', studentEmail: '', guardianEmail: '',
};

export function StudentForm({ initial, submitLabel, pending, onSubmit }: { initial: StudentInput; submitLabel: string; pending: boolean; onSubmit: (v: StudentInput) => void }) {
  const [v, setV] = useState<StudentInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { data: st } = useQuery(structureQuery);
  const { upload, isUploading } = useUpload();
  const set = <K extends keyof StudentInput>(k: K, val: StudentInput[K]) => setV(p => ({ ...p, [k]: val }));
  const fee = st?.classes.find(c => c.id === st.sections.find(s => s.id === v.sectionId)?.classId)?.monthlyFee;

  const submit = () => {
    const r = schema.safeParse(v);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map(i => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    onSubmit(v);
  };
  const onPhoto = async (f?: File) => {
    if (!f) return;
    try { set('photoUrl', (await upload(f)).url); } catch { toast.error('Photo upload failed'); }
  };
  const F = ({ k, label, children }: { k: string; label: string; children: React.ReactNode }) => (
    <div className="space-y-1.5"><Label>{label}</Label>{children}{errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}</div>
  );

  return (
    <div className="grid gap-5 md:grid-cols-[180px_1fr]">
      <label className="relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-muted text-muted-foreground hover:bg-muted/70">
        {v.photoUrl ? <img src={v.photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <><Camera className="h-8 w-8" /><span className="mt-1 text-xs">Student photo</span></>}
        {isUploading && <Loader2 className="absolute h-6 w-6 animate-spin" />}
        <input type="file" accept="image/*" className="hidden" onChange={e => onPhoto(e.target.files?.[0])} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {F({ k: 'fullName', label: 'Full name', children: <Input value={v.fullName} onChange={e => set('fullName', e.target.value)} placeholder="Amina Otieno" /> })}
        {F({ k: 'dateOfBirth', label: 'Date of birth', children: <DatePicker value={fromIso(v.dateOfBirth)} onChange={d => set('dateOfBirth', d ? toIso(d) : null)} /> })}
        {F({ k: 'sectionId', label: 'Class / Section', children: (
          <Select value={v.sectionId || undefined} onValueChange={x => set('sectionId', x)}>
            <SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger>
            <SelectContent>{st?.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        ) })}
        {F({ k: 'gender', label: 'Gender', children: (
          <Select value={v.gender} onValueChange={x => set('gender', x as 'Male' | 'Female')}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="Female">Female</SelectItem><SelectItem value="Male">Male</SelectItem></SelectContent>
          </Select>
        ) })}
        {F({ k: 'guardianName', label: 'Guardian name', children: <Input value={v.guardianName} onChange={e => set('guardianName', e.target.value)} placeholder="Grace Otieno" /> })}
        {F({ k: 'guardianPhone', label: 'Guardian phone', children: <Input value={v.guardianPhone} onChange={e => set('guardianPhone', e.target.value)} placeholder="+254 712 345 678" /> })}
        {F({ k: 'studentEmail', label: 'Student portal email (for sign-in)', children: <Input type="email" value={v.studentEmail ?? ''} onChange={e => set('studentEmail', e.target.value)} placeholder="student@example.com" /> })}
        {F({ k: 'guardianEmail', label: 'Parent portal email (for sign-in)', children: <Input type="email" value={v.guardianEmail ?? ''} onChange={e => set('guardianEmail', e.target.value)} placeholder="parent@example.com" /> })}
        {F({ k: 'familyCode', label: 'Family code (siblings share one)', children: <Input value={v.familyCode} onChange={e => set('familyCode', e.target.value)} placeholder="FAM-120" /> })}
        {F({ k: 'feeDiscount', label: `Monthly discount${fee != null ? ` (class fee ${fee.toLocaleString()})` : ''}`, children: <Input type="number" min={0} value={v.feeDiscount} onChange={e => set('feeDiscount', Number(e.target.value) || 0)} /> })}
        {F({ k: 'emergencyName', label: 'Emergency contact name', children: <Input value={v.emergencyName} onChange={e => set('emergencyName', e.target.value)} /> })}
        {F({ k: 'emergencyPhone', label: 'Emergency contact phone', children: <Input value={v.emergencyPhone} onChange={e => set('emergencyPhone', e.target.value)} /> })}
        {F({ k: 'academicYear', label: 'Academic year', children: <Input value={v.academicYear} onChange={e => set('academicYear', e.target.value)} placeholder="2026-2027" /> })}
        <div className="sm:col-span-2 lg:col-span-3">{F({ k: 'address', label: 'Address', children: <Textarea rows={2} value={v.address} onChange={e => set('address', e.target.value)} /> })}</div>
        <div className="flex justify-end sm:col-span-2 lg:col-span-3">
          <Button onClick={submit} disabled={pending || isUploading}>{pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{submitLabel}</Button>
        </div>
      </div>
    </div>
  );
}
