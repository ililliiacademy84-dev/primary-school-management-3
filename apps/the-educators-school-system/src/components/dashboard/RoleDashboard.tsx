import { Link } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import { Bell, CalendarCheck, ClipboardList, Database, FileBarChart, FileText, HeartPulse, Megaphone, Plane, School, Send, UserPlus, Users } from 'lucide-react';
import { cn } from '@project/components/lib/utils';
import { TILE_BG, type TileColor } from '../kit';
import { KpiDashboard } from './KpiDashboard';
import { ROLE_LABEL } from '../../lib/util';

type Action = { to: string; label: string; icon: LucideIcon; color: TileColor };
const ACTIONS: Record<string, { intro: string; actions: Action[] }> = {
  'School Director': { intro: 'Oversee academics, staff, leave and school performance.', actions: [
    { to: '/students', label: 'Students', icon: Users, color: 'blue' }, { to: '/timetable', label: 'Timetables', icon: CalendarCheck, color: 'teal' },
    { to: '/leave', label: 'Leave & complaints', icon: Plane, color: 'orange' }, { to: '/reports', label: 'Reports', icon: FileBarChart, color: 'cyan' },
    { to: '/notices', label: 'Post notice', icon: Megaphone, color: 'red' }, { to: '/messages', label: 'Messages', icon: Send, color: 'green' } ] },
  Registrar: { intro: 'Admit students, keep records accurate and track attendance.', actions: [
    { to: '/admissions', label: 'Admit student', icon: UserPlus, color: 'green' }, { to: '/students', label: 'Student records', icon: Users, color: 'blue' },
    { to: '/attendance', label: 'Attendance', icon: CalendarCheck, color: 'teal' }, { to: '/leave', label: 'Leave requests', icon: Plane, color: 'orange' },
    { to: '/reports', label: 'Registration reports', icon: FileBarChart, color: 'cyan' } ] },
  'Health Officer': { intro: 'Record check-ups, incidents and playground safety.', actions: [
    { to: '/health', label: 'Health records', icon: HeartPulse, color: 'red' }, { to: '/playground', label: 'Playground', icon: ClipboardList, color: 'green' },
    { to: '/students', label: 'Students', icon: Users, color: 'blue' }, { to: '/notifications', label: 'Notifications', icon: Bell, color: 'orange' } ] },
  'Report Officer': { intro: 'Produce and export school reports.', actions: [
    { to: '/reports', label: 'Reports', icon: FileBarChart, color: 'cyan' }, { to: '/kpis', label: 'KPIs', icon: FileText, color: 'blue' },
    { to: '/students', label: 'Students', icon: Users, color: 'teal' } ] },
  'EMIS Officer': { intro: 'Prepare and sync data with the national EMIS.', actions: [
    { to: '/emis', label: 'EMIS sync', icon: Database, color: 'blue' }, { to: '/reports', label: 'Reports', icon: FileBarChart, color: 'cyan' },
    { to: '/classes', label: 'School structure', icon: School, color: 'teal' } ] },
};

export function RoleDashboard({ role, name }: { role: string; name: string }) {
  const cfg = ACTIONS[role] ?? { intro: '', actions: [] };
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{ROLE_LABEL[role] ?? role} Dashboard</h1>
        <p className="text-sm text-muted-foreground">Welcome, {name.split(' ')[0]}. {cfg.intro}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cfg.actions.map(a => (
          <Link key={a.to} to={a.to as '/'} className={cn('flex flex-col items-center gap-2 rounded-lg p-4 text-center text-sm font-medium text-white shadow-md transition hover:brightness-110', TILE_BG[a.color])}>
            <a.icon className="h-6 w-6" />{a.label}
          </Link>
        ))}
      </div>
      <KpiDashboard />
    </div>
  );
}
