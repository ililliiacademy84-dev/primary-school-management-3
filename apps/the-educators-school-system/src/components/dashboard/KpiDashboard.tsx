import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Activity, BookOpen, CalendarCheck, DoorOpen, GraduationCap, HeartPulse, Layers, Trophy, UserRound, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton } from '@project/components/ui/skeleton';
import { getKpis } from '../../lib/kpi.functions';
import { monthLabel } from '../../lib/util';
import { Panel, PageHeader, StatTile } from '../kit';
import { defaultScope, ScopeFilters, type Scope } from '../ScopeFilters';

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export function KpiDashboard() {
  const { t } = useTranslation();
  const [scope, setScope] = useState<Scope>(defaultScope);
  const { data, isLoading, isFetching } = useQuery({ queryKey: ['students', 'kpis', scope], queryFn: () => getKpis({ data: scope }), placeholderData: keepPreviousData });
  return (
    <div>
      <PageHeader title={t('nav.kpis')} icon={Activity}>{isFetching && <span className="text-xs text-muted-foreground">{t('common.loading')}</span>}</PageHeader>
      <ScopeFilters value={scope} onChange={setScope} />
      {isLoading || !data ? <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div> : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <StatTile value={data.total} label={t('kpi.students')} color="red" icon={Users} to="/students" />
            <StatTile value={data.teachers} label={t('kpi.teachers')} color="gray" icon={GraduationCap} />
            <StatTile value={data.male} label={t('kpi.male')} color="blue" icon={UserRound} />
            <StatTile value={data.female} label={t('kpi.female')} color="pink" icon={UserRound} />
            <StatTile value={data.classrooms} label={t('kpi.classrooms')} color="teal" icon={DoorOpen} />
            <StatTile value={data.levels} label={t('kpi.levels')} color="orange" icon={Layers} />
            <StatTile value={data.attendanceRate == null ? '—' : `${data.attendanceRate}%`} label={t('kpi.attendanceRate')} color="green" icon={CalendarCheck} />
            <StatTile value={data.enrolled} label={t('kpi.enrolled')} color="cyan" icon={BookOpen} />
            <StatTile value={data.healthTotal} label={t('kpi.healthCases')} color="red" icon={HeartPulse} />
            <StatTile value={data.playgroundTotal} label={t('kpi.playground')} color="gray" icon={Trophy} />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title={t('kpi.monthlyEnrollment')} className="lg:col-span-2"><Chart h={240}>
              <BarChart data={data.monthly.map(m => ({ ...m, label: monthLabel(m.month) }))}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Enrolled" fill={COLORS[0]} radius={[4, 4, 0, 0]} /></BarChart>
            </Chart></Panel>
            <Panel title={t('kpi.gender')}><Chart h={240}>
              <PieChart><Pie data={[{ name: 'Male', value: data.male }, { name: 'Female', value: data.female }]} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                <Cell fill={COLORS[1]} /><Cell fill={COLORS[0]} /></Pie><Tooltip /><Legend /></PieChart>
            </Chart></Panel>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title={t('kpi.attendanceTrend')}><Chart h={240}>
              <AreaChart data={data.trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" fontSize={10} tickFormatter={d => d.slice(5)} /><YAxis domain={[0, 100]} fontSize={11} unit="%" /><Tooltip /><Area dataKey="rate" name="Attendance %" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.2} /></AreaChart>
            </Chart></Panel>
            <Panel title={t('kpi.byGrade')}><Chart h={240}>
              <BarChart data={data.byGrade}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Legend /><Bar dataKey="male" name="Male" stackId="g" fill={COLORS[1]} /><Bar dataKey="female" name="Female" stackId="g" fill={COLORS[0]} /></BarChart>
            </Chart></Panel>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title={t('kpi.byLevel')}><Chart h={220}><PieChart><Pie data={data.byLevel} dataKey="value" nameKey="name" outerRadius={80}>{data.byLevel.map((_, i) => <Cell key={i} fill={COLORS[i % 5]} />)}</Pie><Tooltip /><Legend /></PieChart></Chart></Panel>
            <Panel title={t('kpi.healthStats')}><Chart h={220}><BarChart data={data.health} layout="vertical"><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey="name" width={110} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Cases" fill={COLORS[3]} radius={[0, 4, 4, 0]} /></BarChart></Chart></Panel>
            <Panel title={t('kpi.playground')}><Chart h={220}><BarChart data={data.playground}><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Activities" fill={COLORS[2]} radius={[4, 4, 0, 0]} /><Bar dataKey="participants" name="Participants" fill={COLORS[1]} radius={[4, 4, 0, 0]} /></BarChart></Chart></Panel>
          </div>
        </div>
      )}
    </div>
  );
}

function Chart({ h, children }: { h: number; children: React.ReactElement }) {
  return <div className="p-3" style={{ height: h }}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}
