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
import { listAuditLogs } from '../../lib/emis.functions';

export const Route = createFileRoute('/_app/audit')({
  head: () => ({ meta: [{ title: 'Audit Log | The Educators' }] }),
  component: AuditPage,
});

type Row = Awaited<ReturnType<typeof listAuditLogs>>[number];

function AuditPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [dq] = useDebounce(q, 300);
  const { data, isLoading } = useQuery({ queryKey: ['auditLogs', dq], queryFn: () => listAuditLogs({ data: { q: dq } }), placeholderData: keepPreviousData });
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
      {isLoading || !data ? <Skeleton className="h-72" /> : <DataTable data={data} columns={columns} searchPlaceholder={t('common.search')} />}
    </div>
  );
}
