import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FileBarChart, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { cn } from '@project/components/lib/utils';
import { DataTable } from '../../components/DataTable';
import { PageHeader } from '../../components/kit';
import { defaultScope, ScopeFilters, type Scope } from '../../components/ScopeFilters';
import { getReport } from '../../lib/reports.functions';
import { structureQuery } from '../../lib/queries';
import { exportExcel, exportPdf } from '../../lib/export';
import { dateLabel, REPORT_TYPES, type ReportType } from '../../lib/util';

export const Route = createFileRoute('/_app/reports')({
  head: () => ({ meta: [{ title: 'Reports | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: ReportsPage,
});

const LABELS: Record<ReportType, string> = {
  registration: 'Student registration', enrollment: 'Student enrollment', teachers: 'Teachers', gender: 'Gender distribution', grade: 'Grade-level',
  attendance: 'Attendance', health: 'Health monitoring (summary)', playground: 'Playground activities', academicYear: 'Academic year', emis: 'EMIS statistics',
};

function ReportsPage() {
  const { t } = useTranslation();
  const [type, setType] = useState<ReportType>('registration');
  const [scope, setScope] = useState<Scope>(defaultScope);
  const { data, isLoading, isFetching } = useQuery({ queryKey: ['students', 'report', type, scope], queryFn: () => getReport({ data: { type, ...scope } }), placeholderData: keepPreviousData });
  const [busy, setBusy] = useState(false);
  const title = `${LABELS[type]} report`;
  const subtitle = `${dateLabel(scope.from)} – ${dateLabel(scope.to)}${scope.academicYear ? ` · ${scope.academicYear}` : ''}${scope.level ? ` · ${scope.level}` : ''}`;
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch { toast.error(t('msg.error')); } finally { setBusy(false); } };
  const columns = (data?.columns ?? []).map(c => ({ accessorKey: c.key, header: c.label }));
  return (
    <div>
      <PageHeader title={t('rep.title')} icon={FileBarChart}>
        <Button variant="outline" disabled={!data?.rows.length || busy} onClick={() => run(() => exportPdf(title, subtitle, data!.columns, data!.rows))}><FileText className="me-1.5 h-4 w-4" />{t('rep.pdf')}</Button>
        <Button variant="outline" disabled={!data?.rows.length || busy} onClick={() => run(() => exportExcel(title, [{ name: LABELS[type], columns: data!.columns, rows: data!.rows }]))}><FileSpreadsheet className="me-1.5 h-4 w-4" />{t('rep.excel')}</Button>
        <Button disabled={!data?.rows.length} onClick={() => window.print()}><Printer className="me-1.5 h-4 w-4" />{t('common.print')}</Button>
      </PageHeader>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        {REPORT_TYPES.map(r => (
          <button key={r} onClick={() => setType(r)} className={cn('rounded-full border px-3 py-1.5 text-xs font-medium transition-colors', type === r ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}>{LABELS[r]}</button>
        ))}
      </div>
      <div className="no-print"><ScopeFilters value={scope} onChange={setScope} /></div>
      <div className="mb-3 hidden print:block"><h1 className="text-xl font-bold">{title}</h1><p className="text-sm">{subtitle}</p></div>
      <div className="mb-2 flex items-center justify-between text-sm text-muted-foreground"><span>{title} · {data?.rows.length ?? 0} {t('rep.rows')}</span>{isFetching && <span>{t('common.loading')}</span>}</div>
      {isLoading || !data ? <Skeleton className="h-72" /> : <DataTable key={type} data={data.rows} columns={columns} searchPlaceholder={t('common.search')} />}
    </div>
  );
}
