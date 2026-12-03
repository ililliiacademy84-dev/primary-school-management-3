import { useMemo, useState } from 'react';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { Printer, Trophy } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty } from '../kit';
import { getTabulation } from '../../lib/academics.functions';
import { meQuery, structureQuery } from '../../lib/queries';
import { gradeFor } from '../../lib/util';
import { examsQuery, gradesQuery } from './ExamsList';
import { Picker } from './MarksEntry';

type View = 'sheet' | 'marksheets' | 'slips';

export function Tabulation() {
  const { data: exams } = useSuspenseQuery(examsQuery);
  const { data: grades } = useSuspenseQuery(gradesQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const [examId, setExamId] = useState(exams[0]?.id ?? '');
  const [sectionId, setSectionId] = useState(st.sections[0]?.id ?? '');
  const [view, setView] = useState<View>('sheet');
  const combined = examId === 'final';
  const { data, isLoading } = useQuery({ queryKey: ['tabulation', examId, sectionId], queryFn: () => getTabulation({ data: { examId: combined ? null : examId, sectionId } }), enabled: !!examId && !!sectionId });
  const section = st.sections.find(s => s.id === sectionId);
  const subjects = st.subjects.filter(s => s.classId === section?.classId);
  const examName = combined ? 'Final Result (all exams)' : exams.find(e => e.id === examId)?.name ?? '';
  const results = useMemo(() => {
    if (!data) return [];
    const rows = data.students.map(s => {
      const cells = data.cells.filter(c => c.studentId === s.id);
      const obtained = cells.reduce((a, c) => a + c.marks, 0);
      const total = cells.reduce((a, c) => a + c.total, 0);
      const pct = total ? (obtained / total) * 100 : 0;
      return { ...s, cells, obtained, total, pct, grade: grades.length && total ? gradeFor(pct, grades) : null, position: 0 };
    });
    const ranked = [...rows].filter(r => r.total > 0).sort((a, b) => b.pct - a.pct);
    ranked.forEach((r, i) => { r.position = i > 0 && ranked[i - 1].pct === r.pct ? ranked[i - 1].position : i + 1; });
    return rows;
  }, [data, grades]);
  const cell = (r: (typeof results)[number], subId: string) => r.cells.find(c => c.subjectId === subId);
  const ord = (n: number) => {
    if (!n) return '—';
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };
  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap gap-2">
        <Picker value={examId} onChange={setExamId} items={[...exams, { id: 'final', name: 'Final result (combined)' }]} placeholder="Exam" className="w-52" />
        <Picker value={sectionId} onChange={setSectionId} items={st.sections.map(s => ({ id: s.id, name: s.label }))} placeholder="Section" />
        <div className="flex rounded-md border p-0.5">
          {(['sheet', 'marksheets', 'slips'] as View[]).map(v => <Button key={v} size="sm" variant={view === v ? 'default' : 'ghost'} onClick={() => setView(v)}>{v === 'sheet' ? 'Tabulation' : v === 'marksheets' ? 'Mark sheets' : 'Admit slips'}</Button>)}
        </div>
        <Button variant="outline" className="ml-auto" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
      </div>
      {isLoading || !data ? <Skeleton className="h-64" /> : !results.length ? <Empty text="No students in this section." /> : view === 'sheet' ? (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <div className="hidden p-3 text-center font-semibold print:block">{me.schoolName} — {examName} — {section?.label}</div>
          <table className="w-full text-sm">
            <thead className="bg-primary text-primary-foreground"><tr><th className="px-3 py-2 text-left">Student</th>{subjects.map(s => <th key={s.id} className="px-2 py-2">{s.name}</th>)}<th className="px-2">Total</th><th className="px-2">%</th><th className="px-2">Grade</th><th className="px-2">Position</th></tr></thead>
            <tbody>{[...results].sort((a, b) => (a.position || 999) - (b.position || 999)).map(r => (
              <tr key={r.id} className="border-t text-center">
                <td className="px-3 py-1.5 text-left">{r.name}</td>
                {subjects.map(s => <td key={s.id}>{cell(r, s.id)?.marks ?? '—'}</td>)}
                <td>{r.obtained}/{r.total}</td><td>{r.pct.toFixed(1)}</td><td className="font-semibold">{r.grade?.grade ?? '—'}</td>
                <td>{r.position && r.position <= 3 ? <span className="inline-flex items-center gap-1 rounded bg-tile-orange px-2 text-white"><Trophy className="h-3 w-3" />{ord(r.position)}</span> : ord(r.position)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : view === 'marksheets' ? (
        <div className="space-y-4">{results.map(r => (
          <div key={r.id} className="break-after-page rounded-lg border bg-white p-6 text-black">
            <div className="border-b-4 border-primary pb-2 text-center"><div className="text-xl font-bold uppercase text-primary">{me.schoolName}</div><div className="text-sm">Report Card · {examName} · Session {me.session}</div></div>
            <div className="my-3 grid grid-cols-2 gap-1 text-sm sm:grid-cols-4"><div><b>Name:</b> {r.name}</div><div><b>Adm. no:</b> {r.admissionNumber}</div><div><b>Class:</b> {section?.label}</div><div><b>Position:</b> {ord(r.position)} of {results.filter(x => x.total).length}</div></div>
            <table className="w-full border text-sm"><thead className="bg-gray-100"><tr><th className="p-1.5 text-left">Subject</th><th>Marks</th><th>Out of</th><th>Grade</th></tr></thead>
              <tbody>{subjects.map(s => { const c = cell(r, s.id); return <tr key={s.id} className="border-t text-center"><td className="p-1.5 text-left">{s.name}</td><td>{c?.marks ?? '—'}</td><td>{c?.total ?? '—'}</td><td>{c && c.total && grades.length ? gradeFor((c.marks / c.total) * 100, grades).grade : '—'}</td></tr>; })}
                <tr className="border-t text-center font-bold"><td className="p-1.5 text-left">Total</td><td>{r.obtained}</td><td>{r.total}</td><td>{r.grade?.grade ?? '—'} ({r.pct.toFixed(1)}%)</td></tr></tbody></table>
            <div className="mt-3 text-sm"><b>Remark:</b> {r.grade?.remark ?? '—'}</div>
            <div className="mt-10 grid grid-cols-2 gap-10 text-xs"><div className="border-t pt-1 text-center">Class teacher</div><div className="border-t pt-1 text-center">Principal</div></div>
          </div>
        ))}</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">{results.map(r => (
          <div key={r.id} className="rounded-md border-2 border-dashed bg-white p-4 text-sm text-black">
            <div className="text-center font-bold uppercase text-primary">{me.schoolName}</div>
            <div className="mb-2 text-center text-xs">Admit Slip · {examName}</div>
            <div><b>Name:</b> {r.name}</div><div><b>Adm. no:</b> {r.admissionNumber}</div><div><b>Class:</b> {section?.label}</div>
            <div className="mt-6 text-right text-xs">Principal ________</div>
          </div>
        ))}</div>
      )}
    </div>
  );
}
