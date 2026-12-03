import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@project/components/ui/badge';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { listIssuedCertificates, setCertificateStatus } from '../../lib/documents.functions';

const PAGE = 25;

export function IssuedHistory() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['issuedCertificates'], queryFn: () => listIssuedCertificates() });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const m = useMutation({
    mutationFn: (v: { id: string; status: 'Valid' | 'Revoked' }) => setCertificateStatus({ data: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['issuedCertificates'] }),
    onError: e => toast.error(e.message),
  });
  if (!data) return <Skeleton className="h-64" />;
  const rows = data.filter(r => `${r.number} ${r.name} ${r.title} ${r.code}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <Input className="max-w-xs" placeholder="Search number, name, code…" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} />
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2">Number</th><th>Recipient</th><th>Certificate</th><th>Design</th><th>Issued</th><th>Verify</th><th>Status</th><th /></tr></thead>
        <tbody>{rows.slice(page * PAGE, page * PAGE + PAGE).map(r => (
          <tr key={r.id} className="border-b last:border-0">
            <td className="py-2 font-mono text-xs">{r.number}</td><td>{r.name}</td><td>{r.title}</td><td className="text-xs">{r.design}</td><td>{r.issuedOn}<span className="block text-xs text-muted-foreground">{r.issuedBy}</span></td>
            <td><a className="text-primary underline" href={`/verify/${r.code}`} target="_blank" rel="noreferrer">{r.code}</a></td>
            <td><Badge variant={r.status === 'Valid' ? 'secondary' : 'destructive'}>{r.status}</Badge></td>
            <td className="text-right"><Button size="sm" variant="outline" disabled={m.isPending} onClick={() => m.mutate({ id: r.id, status: r.status === 'Valid' ? 'Revoked' : 'Valid' })}>{r.status === 'Valid' ? 'Revoke' : 'Restore'}</Button></td>
          </tr>))}</tbody>
      </table>{!rows.length && <p className="py-6 text-center text-sm text-muted-foreground">No certificates issued yet.</p>}</div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
        <Button size="sm" variant="outline" disabled={(page + 1) * PAGE >= rows.length} onClick={() => setPage(p => p + 1)}>Next</Button>
      </div>
    </div>
  );
}
