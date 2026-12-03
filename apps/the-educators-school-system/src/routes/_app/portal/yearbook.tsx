import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { BookImage, Quote } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Textarea } from '@project/components/ui/textarea';
import { Avatar } from '../../../components/kit';
import { Card, PortalTitle } from '../../../components/StudentShell';
import { getYearbook, saveYearbookQuote } from '../../../lib/portal.functions';

const q = queryOptions({ queryKey: ['portal', 'yearbook'], queryFn: () => getYearbook() });

export const Route = createFileRoute('/_app/portal/yearbook')({
  head: () => ({ meta: [{ title: 'Yearbook | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(q),
  component: Yearbook,
});

function Yearbook() {
  const { data } = useSuspenseQuery(q);
  const me = data.students.find(s => s.me);
  const [quote, setQuote] = useState(me?.quote ?? '');
  const qc = useQueryClient();
  const save = useMutation({ mutationFn: () => saveYearbookQuote({ data: { quote } }), onSuccess: () => { toast.success('Quote saved'); return qc.invalidateQueries({ queryKey: ['portal', 'yearbook'] }); }, onError: e => toast.error(e.message) });
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PortalTitle eyebrow="Memories" icon={BookImage} title={`Yearbook${data.className ? ` — Class ${data.className}` : ''}`} sub="Your classmates and the words they want to be remembered by." />
      <Card>
        <div className="mb-2 text-sm font-semibold">My yearbook quote</div>
        <Textarea maxLength={280} rows={2} value={quote} onChange={e => setQuote(e.target.value)} placeholder="Something to remember this year by…" />
        <div className="mt-2 flex justify-end"><Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>Save quote</Button></div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.students.map(s => (
          <Card key={s.id} className="text-center">
            <Avatar name={s.name} photo={s.photo} className="mx-auto h-24 w-24 text-2xl ring-4 ring-muted" />
            <div className="mt-3 font-semibold">{s.name}</div>
            <div className="text-xs text-muted-foreground">Section {s.section}</div>
            {s.quote && <p className="mt-2 flex gap-1 text-left text-xs italic text-muted-foreground"><Quote className="h-3 w-3 shrink-0" />{s.quote}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
