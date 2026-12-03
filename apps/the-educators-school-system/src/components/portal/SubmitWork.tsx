import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Paperclip, Upload } from 'lucide-react';
import { cn } from '@project/components/lib/utils';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Label } from '@project/components/ui/label';
import { submitAssignment } from '../../lib/portal.functions';

export type Sub = { title: string; answer: string; link: string; files: { url: string; name: string }[]; status: string } | null;

export function SubmitWork({ assignmentId, existing, project, onDone }: { assignmentId: string; existing: Sub; project?: boolean; onDone?: () => void }) {
  const qc = useQueryClient();
  const { upload, isUploading } = useUpload();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [answer, setAnswer] = useState(existing?.answer ?? '');
  const [link, setLink] = useState(existing?.link ?? '');
  const [files, setFiles] = useState<{ url: string; name: string }[]>(existing?.files ?? []);
  const save = useMutation({
    mutationFn: () => submitAssignment({ data: { assignmentId, title, answer, link, fileUrls: files.map(f => f.url) } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['portal'] }); toast.success('Submitted'); onDone?.(); },
    onError: e => toast.error(e.message),
  });
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return toast.error('File is too large');
    try { const { url } = await upload(f); setFiles(x => [...x, { url, name: f.name }]); } catch { toast.error('Upload failed'); }
    e.target.value = '';
  };
  const n = project ? ['Step 1 · Project title', 'Step 2 · Documentation & files', 'Step 3 · Link (GitHub, Drive, video…)', 'Step 4 · Notes'] : ['', 'Files', 'Link', 'Your answer'];
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
      {project && <div className="space-y-1.5"><Label>{n[0]}</Label><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Enter your project title" required /></div>}
      {!project && <div className="space-y-1.5"><Label>{n[3]}</Label><Textarea rows={5} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Write your answer or the flag here…" /></div>}
      <div className="space-y-1.5 rounded-lg border bg-muted/40 p-3">
        <Label>{n[1]}</Label>
        <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm text-muted-foreground">
          {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Browse… <input type="file" className="hidden" onChange={pick} disabled={isUploading} />
        </label>
        {files.map((f, i) => <div key={f.url} className="flex items-center gap-2 text-xs"><Paperclip className="h-3 w-3" /><a href={f.url} target="_blank" rel="noreferrer" className="text-primary underline">{f.name}</a><button type="button" className="text-destructive" onClick={() => setFiles(x => x.filter((_, j) => j !== i))}>remove</button></div>)}
        <p className="text-[11px] text-muted-foreground">PDF, images or documents · max 20 MB each</p>
      </div>
      <div className="space-y-1.5"><Label>{n[2]}</Label><Input type="url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://…" /></div>
      {project && <div className="space-y-1.5"><Label>{n[3]}</Label><Textarea rows={3} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Anything your mentor should know" /></div>}
      <Button type="submit" disabled={save.isPending || isUploading}>{save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}{existing ? 'Resubmit' : 'Submit'}</Button>
    </form>
  );
}

export function StatusPill({ status }: { status: string }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white', status === 'Graded' ? 'bg-foreground' : status === 'Accepted' ? 'bg-tile-green' : status === 'Returned' ? 'bg-tile-red' : 'bg-tile-blue')}><CheckCircle2 className="h-3 w-3" />{status}</span>;
}

