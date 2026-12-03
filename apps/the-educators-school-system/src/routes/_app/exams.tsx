import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader } from '../../components/kit';
import { ExamsList, examsQuery, gradesQuery } from '../../components/exams/ExamsList';
import { MarksEntry } from '../../components/exams/MarksEntry';
import { Tabulation } from '../../components/exams/Tabulation';
import { GradeScale } from '../../components/exams/GradeScale';
import { meQuery, structureQuery } from '../../lib/queries';

export const Route = createFileRoute('/_app/exams')({
  head: () => ({ meta: [{ title: 'Exams | The Educators' }] }),
  loader: ({ context }) => Promise.all([context.queryClient.query(examsQuery), context.queryClient.query(gradesQuery), context.queryClient.query(structureQuery)]),
  component: Exams,
});

function Exams() {
  const { data: me } = useSuspenseQuery(meQuery);
  const admin = me.staff?.role === 'Super Admin';
  return (
    <div>
      <PageHeader title="Exam Management" icon={GraduationCap} />
      <Tabs defaultValue="marks">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="marks">Marks entry</TabsTrigger>
          <TabsTrigger value="tabulation">Tabulation & positions</TabsTrigger>
          <TabsTrigger value="exams">Exam list</TabsTrigger>
          <TabsTrigger value="grades">Grade scale</TabsTrigger>
        </TabsList>
        <TabsContent value="marks"><MarksEntry /></TabsContent>
        <TabsContent value="tabulation"><Tabulation /></TabsContent>
        <TabsContent value="exams"><ExamsList canEdit={admin} /></TabsContent>
        <TabsContent value="grades"><GradeScale canEdit={admin} /></TabsContent>
      </Tabs>
    </div>
  );
}
