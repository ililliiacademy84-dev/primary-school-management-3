import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { FileText, Printer } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Label } from '@project/components/ui/label';
import { Skeleton } from '@project/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Empty, PageHeader } from '../../../components/kit';
import { getTabulation, listExams, listGrades } from '../../../lib/academics.functions';
import { structureQuery } from '../../../lib/queries';
import { gradeFor } from '../../../lib/util';
import { useRole } from '../../../lib/useRole';
import { moduleQuery } from '../../../components/ModuleManager';

export const Route = createFileRoute('/_app/print/exam')({
  head: () => ({ meta: [{ title: 'Admit cards & mark sheets | The Educators' }] }),
  component: PrintExam,
});

function PrintExam() {
  const { school, session } = useRole();
  const [mode, setMode] = useState<'admit' | 'sheet'>('sheet');
  const [examId, setExam] = useState('final');
  const [sectionId, setSection] = useState('');
  const { data: st } = useQuery(structureQuery);
  const { data: exams = [] } = useQuery({ queryKey: ['exams'], queryFn: () => listExams() });
  const { data: grades = [] } = useQuery({ queryKey: ['grades'], queryFn: () => listGrades() });
  const { data: tt = [] } = useQuery(moduleQuery('timetable'));
  const { data, isLoading } = useQuery({
    queryKey: ['marks', 'tab', examId, sectionId], enabled: !!sectionId,
    queryFn: () => getTabulation({ data: { examId: examId === 'final' ? null : examId, sectionId } }),
  });
  const section = st?.sections.find(s => s.id === sectionId);
  const subjects = st?.subjects.filter(s => s.classId === section?.classId) ?? [];
  const examName = examId === 'final' ? 'Final result (all exams combined)' : exams.find(e => e.id === examId)?.name ?? '';
  const schedule = tt.filter(t => t.exam === examId && t.class === section?.classId);
  return (
    <div className="space-y-4">
      <PageHeader title="Admit cards & mark sheets" icon={FileText} />
      <div className="no-print flex flex-wrap items-end gap-3">
        <div className="space-y-1.5"><Label>Print</Label><Select value={mode} onValueChange={v => setMode(v as typeof mode)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="sheet">Mark sheets</SelectItem><SelectItem value="admit">Admit cards / slips</SelectItem></SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Exam / test</Label><Select value={examId} onValueChange={setExam}><SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
          <SelectContent>{mode === 'sheet' && <SelectItem value="final">Final / combined result</SelectItem>}{exams.map(e => <SelectItem key={e.id} value={e.id}>{e.name} · {e.kind}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Section</Label><Select value={sectionId || undefined} onValueChange={setSection}><SelectTrigger className="w-48"><SelectValue placeholder="Choose section" /></SelectTrigger>
          <SelectContent>{st?.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select></div>
        <Button disabled={!data?.students.length || (mode === 'admit' && examId === 'final')} onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
      </div>
      {!sectionId ? <Empty text="Choose an exam and a section." /> : isLoading ? <Skeleton className="h-80" /> : !data?.students.length ? <Empty text="No students in this section." /> : mode === 'admit' ? (
        <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          {data.students.map(s => (
            <div key={s.id} className="break-inside-avoid rounded-lg border-2 border-dashed border-primary bg-white p-4 text-sm text-black">
              <div className="text-center font-bold">{school}</div>
              <div className="mb-2 text-center text-xs uppercase tracking-wider">Admit card · {examName}</div>
              <div>Name: <b>{s.name}</b></div><div>Adm. No: {s.admissionNumber} · {section?.label}</div>
              {schedule.length > 0 && <table className="mt-2 w-full text-xs"><tbody>{schedule.map(t => <tr key={t.id} className="border-t"><td>{String(t.subject)}</td><td>{String(t.entryDate ?? '')}</td><td>{String(t.startTime ?? '')}–{String(t.endTime ?? '')}</td></tr>)}</tbody></table>}
              <div className="mt-6 flex justify-between text-xs"><span className="border-t border-black px-3">Class teacher</span><span className="border-t border-black px-3">Head of School</span></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {data.students.map(s => {
            const cells = subjects.map(sub => ({ sub, c: data.cells.find(c => c.studentId === s.id && c.subjectId === sub.id) }));
            const marks = cells.reduce((a, x) => a + (x.c?.marks ?? 0), 0);
            const total = cells.reduce((a, x) => a + (x.c?.total ?? 0), 0);
            const pct = total ? (marks / total) * 100 : 0;
            return (
              <div key={s.id} className="mx-auto max-w-3xl break-after-page rounded-lg border bg-white p-6 text-sm text-black">
                <div className="text-center"><div className="text-lg font-bold">{school}</div><div className="text-xs uppercase tracking-wider">Mark sheet · {examName} · {session}</div></div>
                <div className="my-3 flex justify-between"><span>Name: <b>{s.name}</b></span><span>Adm. No: {s.admissionNumber}</span><span>{section?.label}</span></div>
                <table className="w-full border text-left"><thead className="bg-gray-100"><tr><th className="p-1.5">Subject</th><th className="p-1.5">Marks</th><th className="p-1.5">Out of</th><th className="p-1.5">Grade</th></tr></thead>
                  <tbody>{cells.map(({ sub, c }) => <tr key={sub.id} className="border-t"><td className="p-1.5">{sub.name}</td><td className="p-1.5">{c?.marks ?? '—'}</td><td className="p-1.5">{c?.total ?? '—'}</td><td className="p-1.5">{c && c.total && grades.length ? gradeFor((c.marks / c.total) * 100, grades)?.grade : '—'}</td></tr>)}</tbody>
                  <tfoot className="border-t font-semibold"><tr><td className="p-1.5">Total</td><td className="p-1.5">{marks}</td><td className="p-1.5">{total}</td><td className="p-1.5">{pct.toFixed(1)}% {grades.length ? gradeFor(pct, grades)?.grade : ''}</td></tr></tfoot></table>
                <div className="mt-10 flex justify-between text-xs"><span className="border-t border-black px-4">Class teacher</span><span className="border-t border-black px-4">Parent</span><span className="border-t border-black px-4">Head of School</span></div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
