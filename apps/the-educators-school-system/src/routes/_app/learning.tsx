import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { BookOpenCheck, Printer, Video } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';
import type { Row } from '../../lib/modules';
import { dateLabel } from '../../lib/util';
import { useRole } from '../../lib/useRole';

export const Route = createFileRoute('/_app/learning')({
  head: () => ({ meta: [{ title: 'Learning | The Educators' }] }),
  component: Learning,
});

function QuizPreview({ quiz, onClose }: { quiz: Row; onClose: () => void }) {
  const [answers, setAnswers] = useState(false);
  const qs = String(quiz.questions ?? '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [q, a] = l.split('|'); return { q: q.trim(), a: a?.trim() ?? '' }; });
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{String(quiz.title)}</DialogTitle></DialogHeader>
        <div className="print-area space-y-3 bg-white text-black">
          <p className="text-sm">{String(quiz.subjectName ?? '')} · {dateLabel(quiz.quizDate as string)} · Name: ____________________</p>
          <ol className="list-decimal space-y-3 ps-5">{qs.map((x, i) => <li key={i}>{x.q}{answers && x.a && <span className="ms-2 font-semibold text-primary">→ {x.a}</span>}<div className="mt-2 border-b border-dashed" /></li>)}</ol>
          {!qs.length && <p className="text-sm text-muted-foreground">No questions yet — edit the quiz to add some.</p>}
        </div>
        <div className="no-print flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAnswers(a => !a)}>{answers ? 'Hide' : 'Show'} answers</Button>
          <Button onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Learning() {
  const { is } = useRole();
  const canEdit = is('Super Admin', 'School Director', 'Teacher');
  const [quiz, setQuiz] = useState<Row | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader title="Study Materials, Online Classes & Quizzes" icon={BookOpenCheck} />
      <Tabs defaultValue="materials">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="materials">Study materials & lectures</TabsTrigger><TabsTrigger value="online"><Video className="mr-1.5 h-3.5 w-3.5" />Online classes</TabsTrigger>{canEdit && <TabsTrigger value="quizzes">Quizzes</TabsTrigger>}</TabsList>
        <TabsContent value="materials"><ModuleManager module="materials" canEdit={canEdit} /></TabsContent>
        <TabsContent value="online"><ModuleManager module="online" canEdit={canEdit} defaults={{ platform: 'Google Meet' }}
          rowActions={r => r.meetingLink ? <Button asChild size="sm" className="h-7"><a href={String(r.meetingLink)} target="_blank" rel="noreferrer">Join</a></Button> : null} /></TabsContent>
        {canEdit && <TabsContent value="quizzes"><ModuleManager module="quizzes" canEdit rowActions={r => <Button size="sm" variant="outline" className="h-7" onClick={() => setQuiz(r)}>Open</Button>} /></TabsContent>}
      </Tabs>
      {quiz && <QuizPreview quiz={quiz} onClose={() => setQuiz(null)} />}
    </div>
  );
}
