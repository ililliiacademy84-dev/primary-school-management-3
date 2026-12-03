import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useDebounce } from 'use-debounce';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Skeleton } from '@project/components/ui/skeleton';
import { DataTable } from '../../components/DataTable';
import { PageHeader } from '../../components/kit';
import { listAuditEntities, listAuditLogs } from '../../lib/emis.functions';
import { DatePicker } from '@project/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { fromIso, toIso } from '../../lib/util';

export const Route = createFileRoute('/_app/audit')({
  head: () => ({ meta: [{ title: 'Audit Log | The Educators' }] }),
  component: AuditPage,
});

type Row = Awaited<ReturnType<typeof listAuditLogs>>[number];

function AuditPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [dq] = useDebounce(q, 300);
  const [entity, setEntity] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data: entities = [] } = useQuery({ queryKey: ['auditLogs', 'entities'], queryFn: () => listAuditEntities() });
  const filters = { q: dq, entity: entity === 'all' ? '' : entity, from, to };
  const { data, isLoading } = useQuery({ queryKey: ['auditLogs', filters], queryFn: () => listAuditLogs({ data: filters }), placeholderData: keepPreviousData });
  const columns = useMemo<ColumnDef<Row>[]>(() => [
    { accessorKey: 'createdAt', header: 'When', cell: c => c.row.original.createdAt ? new Date(c.row.original.createdAt).toLocaleString() : '' },
    { accessorKey: 'actor', header: 'Who' },
    { accessorKey: 'action', header: 'Action' },
    { accessorKey: 'entity', header: 'Record' },
    { accessorKey: 'details', header: 'Details' },
  ], []);
  return (
    <div>
      <PageHeader title={t('nav.audit')} icon={ShieldCheck}><Input className="w-64" placeholder="Search server-side…" value={q} onChange={e => setQ(e.target.value)} /></PageHeader>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={entity} onValueChange={setEntity}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All modules</SelectItem>{entities.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent></Select>
        <div className="w-44"><DatePicker value={fromIso(from)} onChange={d => setFrom(d ? toIso(d) : '')} /></div>
        <span className="text-sm text-muted-foreground">to</span>
        <div className="w-44"><DatePicker value={fromIso(to)} onChange={d => setTo(d ? toIso(d) : '')} /></div>
      </div>
      {isLoading || !data ? <Skeleton className="h-72" /> : <DataTable data={data} columns={columns} searchPlaceholder={t('common.search')} />}
    </div>
  );
}
