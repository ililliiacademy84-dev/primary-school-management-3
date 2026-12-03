import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Empty } from '../kit';
import { getMarksSheet, saveMarks } from '../../lib/academics.functions';
import { meQuery, structureQuery } from '../../lib/queries';
import { gradeFor } from '../../lib/util';
import { examsQuery, gradesQuery } from './ExamsList';

export function Picker({ value, onChange, items, placeholder, className = 'w-44' }: { value: string; onChange: (v: string) => void; items: { id: string; name: string }[]; placeholder: string; className?: string }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger className={className}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{items.map(i => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function MarksEntry() {
  const { data: exams } = useSuspenseQuery(examsQuery);
  const { data: grades } = useSuspenseQuery(gradesQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const teacherId = me.staff?.role === 'Teacher' ? me.staff.id : null;
  const [examId, setExamId] = useState(exams[0]?.id ?? '');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const sections = useMemo(() => teacherId ? st.sections.filter(s => st.subjects.some(sb => sb.classId === s.classId && sb.teacherId === teacherId)) : st.sections, [st, teacherId]);
  const classId = st.sections.find(s => s.id === sectionId)?.classId;
  const subjects = st.subjects.filter(s => s.classId === classId && (!teacherId || s.teacherId === teacherId));
  const exam = exams.find(e => e.id === examId);
  const ready = !!(examId && sectionId && subjectId);
  const { data, isLoading } = useQuery({ queryKey: ['marks', examId, sectionId, subjectId], queryFn: () => getMarksSheet({ data: { examId, sectionId, subjectId } }), enabled: ready });
  const [rows, setRows] = useState<Record<string, { marks: string; remark: string }>>({});
  useEffect(() => setRows(Object.fromEntries((data ?? []).map(r => [r.studentId, { marks: r.marks == null ? '' : String(r.marks), remark: r.remark }]))), [data]);
  const qc = useQueryClient();
  const total = exam?.totalMarks ?? 100;
  const invalid = Object.values(rows).some(r => r.marks !== '' && (isNaN(Number(r.marks)) || Number(r.marks) < 0 || Number(r.marks) > total));
  const save = useMutation({
    mutationFn: () => saveMarks({ data: { examId, subjectId, rows: Object.entries(rows).map(([studentId, r]) => ({ studentId, marks: r.marks === '' ? null : Number(r.marks), remark: r.remark })) } }),
    onSuccess: async () => { toast.success('Marks saved'); await qc.invalidateQueries({ queryKey: ['marks'] }); qc.invalidateQueries({ queryKey: ['tabulation'] }); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Picker value={examId} onChange={setExamId} items={exams} placeholder="Exam" />
        <Picker value={sectionId} onChange={v => { setSectionId(v); setSubjectId(''); }} items={sections.map(s => ({ id: s.id, name: s.label }))} placeholder="Class / section" />
        <Picker value={subjectId} onChange={setSubjectId} items={subjects} placeholder="Subject" />
        {exam && <span className="flex items-center rounded-md border px-3 text-sm">Out of {total}</span>}
      </div>
      {!ready ? <Empty text="Choose an exam, section and subject to enter marks." /> : isLoading ? <Skeleton className="h-64" /> : !data?.length ? <Empty text="No students in this section." /> : (
        <>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-primary text-primary-foreground"><tr>{['Adm. No', 'Student', 'Marks', 'Grade', 'Teacher remark'].map(h => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
              <tbody>{data.map(s => {
                const r = rows[s.studentId] ?? { marks: '', remark: '' };
                const pct = r.marks === '' ? null : (Number(r.marks) / total) * 100;
                const g = pct == null || !grades.length ? null : gradeFor(pct, grades);
                const bad = r.marks !== '' && (isNaN(Number(r.marks)) || Number(r.marks) < 0 || Number(r.marks) > total);
                return (
                  <tr key={s.studentId} className="border-t">
                    <td className="px-3 py-1.5">{s.admissionNumber}</td><td className="px-3 py-1.5">{s.name}</td>
                    <td className="px-3 py-1.5"><Input className={`h-8 w-20 ${bad ? 'border-destructive' : ''}`} inputMode="decimal" value={r.marks} onChange={e => setRows({ ...rows, [s.studentId]: { ...r, marks: e.target.value } })} /></td>
                    <td className="px-3 py-1.5 font-semibold">{g?.grade ?? '—'}</td>
                    <td className="px-3 py-1.5"><Input className="h-8" placeholder={g?.remark ?? ''} value={r.remark} onChange={e => setRows({ ...rows, [s.studentId]: { ...r, remark: e.target.value } })} /></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
          <div className="flex items-center justify-end gap-3">
            {invalid && <span className="text-sm text-destructive">Marks must be between 0 and {total}</span>}
            <Button disabled={invalid || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save marks</Button>
          </div>
        </>
      )}
    </div>
  );
}
