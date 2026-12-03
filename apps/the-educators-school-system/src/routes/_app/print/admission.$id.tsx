import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, Printer } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { Empty } from '../../../components/kit';
import { getStudentProfile } from '../../../lib/students.functions';
import { meQuery, structureQuery } from '../../../lib/queries';
import { dateLabel, money } from '../../../lib/util';

export const Route = createFileRoute('/_app/print/admission/$id')({
  head: () => ({ meta: [{ title: 'Admission form | The Educators' }] }),
  component: AdmissionForm,
});

function AdmissionForm() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({ queryKey: ['students', 'detail', id], queryFn: () => getStudentProfile({ data: { id } }) });
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: st } = useSuspenseQuery(structureQuery);
  if (isLoading) return <Skeleton className="h-96" />;
  if (!data) return <Empty text="Student not found." />;
  const s = data.student;
  const sec = st.sections.find(x => x.id === s.sectionId);
  const fee = st.classes.find(c => c.id === sec?.classId)?.monthlyFee ?? 0;
  const rows: [string, string][] = [['Admission number', String(s.admissionNumber)], ['Admission date', dateLabel(s.admissionDate)], ['Full name', s.fullName], ['Date of birth', dateLabel(s.dateOfBirth)], ['Gender', s.gender], ['Class / Section', sec?.label ?? ''], ['Guardian name', s.guardianName], ['Guardian phone', s.guardianPhone], ['Family code', s.familyCode || '—'], ['Address', s.address || '—'], ['Monthly fee', money(fee)], ['Monthly discount', money(s.feeDiscount)]];
  return (
    <div className="space-y-4">
      <div className="no-print flex gap-2">
        <Button variant="outline" asChild><Link to="/students/$id" params={{ id }}><ArrowLeft className="mr-1.5 h-4 w-4" />Profile</Link></Button>
        <Button onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print form</Button>
      </div>
      <div className="mx-auto max-w-3xl rounded-lg border bg-white p-8 text-black shadow-sm print:border-0 print:shadow-none">
        <div className="flex items-center gap-4 border-b-4 border-primary pb-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white"><BookOpen className="h-8 w-8" /></div>
          <div className="flex-1"><div className="text-2xl font-bold uppercase text-primary">{me.schoolName}</div><div className="text-sm text-gray-600">Student Admission Form · Session {me.session}</div></div>
          {s.photo ? <img src={s.photo} alt="" className="h-28 w-24 rounded border object-cover" /> : <div className="flex h-28 w-24 items-center justify-center rounded border text-xs text-gray-400">Photo</div>}
        </div>
        <table className="mt-6 w-full text-sm">
          <tbody>{rows.map(([k, v]) => <tr key={k} className="border-b"><td className="w-1/3 py-2 font-medium text-gray-600">{k}</td><td className="py-2">{v}</td></tr>)}</tbody>
        </table>
        <div className="mt-16 grid grid-cols-2 gap-10 text-sm"><div className="border-t pt-1 text-center">Parent / Guardian signature</div><div className="border-t pt-1 text-center">Principal signature & stamp</div></div>
      </div>
    </div>
  );
}
