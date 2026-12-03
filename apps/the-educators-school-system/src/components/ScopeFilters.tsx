import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { DatePicker } from '@project/components/ui/date-picker';
import { structureQuery } from '../lib/queries';
import { listYears } from '../lib/years.functions';
import { LEVELS, fromIso, toIso } from '../lib/util';

export type Scope = { academicYear: string; level: string; classId: string; sectionId: string; from: string; to: string };
const ANY = '__all';

function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <Select value={value || ANY} onValueChange={v => onChange(v === ANY ? '' : v)}>
        <SelectTrigger className="h-9 min-w-36 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={ANY}>{t('common.all')}</SelectItem>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

export function ScopeFilters({ value, onChange, dates = true }: { value: Scope; onChange: (v: Scope) => void; dates?: boolean }) {
  const { t } = useTranslation();
  const { data: st } = useSuspenseQuery(structureQuery);
  const { data: years = [] } = useQuery({ queryKey: ['academicYears'], queryFn: () => listYears() });
  const classes = st.classes.filter(c => !value.level || c.level === value.level);
  const sections = st.sections.filter(s => (!value.classId || s.classId === value.classId) && classes.some(c => c.id === s.classId));
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3 shadow-sm">
      <Pick label="Academic year" value={value.academicYear} onChange={v => onChange({ ...value, academicYear: v })} options={years.map(y => ({ value: y.name, label: y.name }))} />
      <Pick label="Educational level" value={value.level} onChange={v => onChange({ ...value, level: v, classId: '', sectionId: '' })} options={LEVELS.map(l => ({ value: l, label: l }))} />
      <Pick label="Grade" value={value.classId} onChange={v => onChange({ ...value, classId: v, sectionId: '' })} options={classes.map(c => ({ value: c.id, label: c.name }))} />
      <Pick label="Class / section" value={value.sectionId} onChange={v => onChange({ ...value, sectionId: v })} options={sections.map(s => ({ value: s.id, label: s.label }))} />
      {dates && <>
        <div className="space-y-1"><div className="text-xs font-medium text-muted-foreground">{t('common.from')}</div><DatePicker value={fromIso(value.from)} onChange={d => d && onChange({ ...value, from: toIso(d) })} /></div>
        <div className="space-y-1"><div className="text-xs font-medium text-muted-foreground">{t('common.to')}</div><DatePicker value={fromIso(value.to)} onChange={d => d && onChange({ ...value, to: toIso(d) })} /></div>
      </>}
    </div>
  );
}

export function defaultScope(): Scope {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 30);
  return { academicYear: '', level: '', classId: '', sectionId: '', from: toIso(from), to: toIso(to) };
}
