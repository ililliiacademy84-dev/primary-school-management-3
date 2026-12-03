import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, Database, FileSpreadsheet, FileText, Info, ShieldCheck, Upload, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { PageHeader, Panel } from '../../components/kit';
import { getEmisDataset, importEmisFile, listEmisLogs, logEmisExport, validateEmis } from '../../lib/emis.functions';
import { exportCsv, exportExcel } from '../../lib/export';

const logsQuery = queryOptions({ queryKey: ['emisLogs'], queryFn: () => listEmisLogs() });

export const Route = createFileRoute('/_app/emis')({
  head: () => ({ meta: [{ title: 'EMIS Integration | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(logsQuery),
  component: EmisPage,
});

const ICON = { Success: CheckCircle2, Warning: AlertTriangle, Failed: XCircle } as Record<string, typeof Info>;
const COLOR = { Success: 'text-tile-green', Warning: 'text-tile-orange', Failed: 'text-destructive' } as Record<string, string>;

function EmisPage() {
  const { t } = useTranslation();
  const { data: logs } = useSuspenseQuery(logsQuery);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['emisLogs'] });
  const [issues, setIssues] = useState<string[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const validate = useMutation({
    mutationFn: () => validateEmis(),
    onSuccess: async r => { setIssues(r.issues.map(i => `${i.entity} ${i.record}: ${i.problem}`)); await refresh(); toast.success(`${r.total} records checked, ${r.issues.length} issues`); },
    onError: e => toast.error(e.message),
  });
  const exportFile = useMutation({
    mutationFn: async (format: 'CSV' | 'Excel') => {
      const d = await getEmisDataset();
      const enrolCols = [{ key: 'level', label: 'Educational level' }, { key: 'className', label: 'Grade' }, { key: 'male', label: 'Male' }, { key: 'female', label: 'Female' }, { key: 'total', label: 'Total' }];
      const teacherCols = [{ key: 'teacherId', label: 'Teacher ID' }, { key: 'name', label: 'Name' }, { key: 'gender', label: 'Gender' }, { key: 'qualification', label: 'Qualification' }, { key: 'specialization', label: 'Specialization' }, { key: 'levels', label: 'Levels' }, { key: 'status', label: 'Status' }];
      const studentCols = [{ key: 'studentId', label: 'Student ID' }, { key: 'name', label: 'Name' }, { key: 'gender', label: 'Gender' }, { key: 'dateOfBirth', label: 'Date of birth' }, { key: 'level', label: 'Level' }, { key: 'className', label: 'Grade' }, { key: 'academicYear', label: 'Academic year' }, { key: 'enrolled', label: 'Enrolled' }];
      const schoolRows = [{ k: 'School name', v: d.school.name }, { k: 'Academic session', v: d.school.session }, { k: 'PPS full name', v: d.school.ppsName }, { k: 'Attendance rate (30 days)', v: d.attendanceRate30d == null ? '' : `${d.attendanceRate30d}%` }, { k: 'Prepared at', v: d.school.preparedAt }];
      if (format === 'Excel')
        await exportExcel('emis-export', [
          { name: 'School', columns: [{ key: 'k', label: 'Field' }, { key: 'v', label: 'Value' }], rows: schoolRows },
          { name: 'Enrollment', columns: enrolCols, rows: d.enrollment }, { name: 'Teachers', columns: teacherCols, rows: d.teachers }, { name: 'Students', columns: studentCols, rows: d.students },
        ]);
      else exportCsv('emis-students', studentCols, d.students);
      await logEmisExport({ data: { format, recordCount: d.students.length + d.teachers.length } });
    },
    onSuccess: refresh, onError: e => toast.error(e.message),
  });
  const importFile = useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text();
      const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim());
      const cells = (l: string) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) ?? []).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim());
      const head = cells(lines[0] ?? '').map(h => h.toLowerCase());
      const iId = head.findIndex(h => h.includes('student id')), iName = head.findIndex(h => h === 'name' || h.includes('student name'));
      if (iId < 0 || iName < 0) throw new Error('The file needs “Student ID” and “Name” columns (as in the CSV export).');
      const rows = lines.slice(1).map(cells).map(c => ({ studentId: c[iId] ?? '', name: c[iName] ?? '' })).filter(r => r.studentId);
      return importEmisFile({ data: { fileName: file.name, rows } });
    },
    onSuccess: async r => { setIssues(r.issues); await refresh(); toast.success(`Import ${r.status.toLowerCase()}: ${r.issues.length} issues`); },
    onError: e => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <PageHeader title={t('emis.title')} icon={Database} />
      <div className="flex items-start gap-3 rounded-lg border border-tile-orange/40 bg-tile-orange/10 p-4 text-sm">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-tile-orange" />
        <div><div className="font-semibold">{t('emis.status')}: File exchange (demonstration)</div><p className="text-muted-foreground">{t('emis.notConnected')} When the Ministry provides official API access and documentation, it can be connected here.</p></div>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <Action icon={ShieldCheck} title={t('emis.validate')} text="Find missing gender, birth dates, levels, teacher IDs." onClick={() => validate.mutate()} pending={validate.isPending} />
        <Action icon={FileSpreadsheet} title={`${t('emis.export')} (Excel)`} text="School, enrollment, teachers and students sheets." onClick={() => exportFile.mutate('Excel')} pending={exportFile.isPending} />
        <Action icon={FileText} title={`${t('emis.export')} (CSV)`} text="Student list in EMIS-compatible columns." onClick={() => exportFile.mutate('CSV')} pending={exportFile.isPending} />
        <label className={cn('flex cursor-pointer flex-col gap-1 rounded-lg border bg-card p-4 shadow-sm transition hover:border-primary', importFile.isPending && 'pointer-events-none opacity-60')}>
          <Upload className="h-5 w-5 text-primary" /><span className="font-semibold">{t('emis.import')} (CSV)</span><span className="text-xs text-muted-foreground">Reconcile a returned EMIS list with school records.</span>
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) importFile.mutate(f); e.target.value = ''; }} />
        </label>
      </div>
      {issues && (
        <Panel title={`Latest result — ${issues.length} issue${issues.length === 1 ? '' : 's'}`}>
          <div className="max-h-64 overflow-y-auto p-3 text-sm">{issues.length === 0 ? <p className="text-tile-green">All checks passed.</p> : issues.map((i, k) => <div key={k} className="border-b py-1 last:border-0">{i}</div>)}</div>
        </Panel>
      )}
      <Panel title={t('emis.history')}>
        <div className="divide-y text-sm">
          {logs.length === 0 && <p className="p-4 text-muted-foreground">{t('common.none')}</p>}
          {logs.map(l => { const I = ICON[l.status] ?? Info; return (
            <div key={l.id} className="px-4 py-2.5">
              <button className="flex w-full flex-wrap items-center gap-3 text-start" onClick={() => setOpen(open === l.id ? null : l.id)}>
                <I className={cn('h-4 w-4', COLOR[l.status])} /><span className="font-medium">{l.title}</span><span className="rounded bg-muted px-1.5 text-xs">{l.kind}</span>
                <span className="text-xs text-muted-foreground">{l.recordCount} records · {l.runBy || '—'} · {l.createdAt ? new Date(l.createdAt).toLocaleString() : ''}</span>
                {l.errors && <span className="ms-auto text-xs text-primary">{open === l.id ? 'Hide' : 'Show'} error log</span>}
              </button>
              {open === l.id && l.errors && <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-xs">{l.errors}</pre>}
            </div>
          ); })}
        </div>
      </Panel>
    </div>
  );
}

function Action({ icon: I, title, text, onClick, pending }: { icon: typeof Info; title: string; text: string; onClick: () => void; pending: boolean }) {
  return (
    <button disabled={pending} onClick={onClick} className="flex flex-col gap-1 rounded-lg border bg-card p-4 text-start shadow-sm transition hover:border-primary disabled:opacity-60">
      <I className="h-5 w-5 text-primary" /><span className="font-semibold">{pending ? '…' : title}</span><span className="text-xs text-muted-foreground">{text}</span>
    </button>
  );
}
