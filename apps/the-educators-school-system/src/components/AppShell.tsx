import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebounce } from 'use-debounce';
import { useTranslation } from 'react-i18next';
import { ScanFace, Fingerprint, Globe, Workflow, ShieldEllipsis } from 'lucide-react';
import {
  Activity, Bell, BookOpen, CalendarCheck, ClipboardList, Database, FileBarChart, GraduationCap, HeartPulse, LayoutDashboard, Languages, LogOut, Megaphone, Menu,
  NotebookPen, School, Search, Settings, ShieldCheck, TrendingDown, UserCircle, UserPlus, Users, UsersRound, Wallet,
  CalendarClock, Plane, ListChecks, Banknote, Calculator, IdCard, BookOpenCheck, Package, Bus, Send, FileText,
} from 'lucide-react';
import { logout } from 'zitejs/auth';
import { Sheet, SheetContent } from '@project/components/ui/sheet';
import { Popover, PopoverContent, PopoverTrigger } from '@project/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@project/components/ui/select';
import { cn } from '@project/components/lib/utils';
import { searchStudents } from '../lib/core.functions';
import { listMyNotifications, markNotificationsRead } from '../lib/notifications.functions';
import { roleAllowed, ROLE_LABEL, type Role } from '../lib/util';
import { applyDir, LANGUAGES, setLanguage } from '../i18n';
import { Avatar } from './kit';
import { QuickActions, TopbarCounters } from './QuickActions';

type NavItem = { to: string; key: string; label?: string; icon: typeof Users; roles: Role[] };
const ALL: Role[] = ['Super Admin', 'Accountant', 'Teacher', 'School Director', 'Registrar', 'Health Officer', 'Report Officer', 'EMIS Officer'];
const NOT_TEACHER = ALL.filter(r => r !== 'Teacher');
export const NAV: NavItem[] = [
  { to: '/', key: 'nav.dashboard', icon: LayoutDashboard, roles: ALL },
  { to: '/kpis', key: 'nav.kpis', icon: Activity, roles: NOT_TEACHER },
  { to: '/admissions', key: 'nav.admissions', icon: UserPlus, roles: ['Super Admin', 'Accountant', 'Registrar', 'School Director'] },
  { to: '/students', key: 'nav.students', icon: Users, roles: ALL },
  { to: '/staff', key: 'nav.staff', icon: UsersRound, roles: ['Super Admin'] },
  { to: '/classes', key: 'nav.classes', icon: School, roles: ['Super Admin'] },
  { to: '/attendance', key: 'nav.attendance', icon: CalendarCheck, roles: ['Super Admin', 'School Director', 'Registrar', 'Teacher'] },
  { to: '/biometrics', key: 'nav.biometrics', label: 'Face & Fingerprint Attendance', icon: ScanFace, roles: ['Super Admin', 'School Director', 'Registrar', 'Teacher'] },
  { to: '/devices', key: 'nav.devices', label: 'Attendance Devices', icon: Fingerprint, roles: ['Super Admin', 'School Director', 'Registrar'] },
  { to: '/health', key: 'nav.health', icon: HeartPulse, roles: ['Super Admin', 'Health Officer'] },
  { to: '/playground', key: 'nav.playground', icon: ClipboardList, roles: ['Super Admin', 'School Director', 'Teacher', 'Health Officer'] },
  { to: '/timetable', key: 'nav.timetable', label: 'Timetable Management', icon: CalendarClock, roles: ALL },
  { to: '/learning', key: 'nav.learning', label: 'Study Materials & Online Classes', icon: BookOpenCheck, roles: ALL },
  { to: '/coursework', key: 'nav.coursework', label: 'Tasks, Projects & QR Attendance', icon: ListChecks, roles: ['Super Admin', 'School Director', 'Teacher'] },
  { to: '/leave', key: 'nav.leave', label: 'Leave & Complaints', icon: Plane, roles: ALL },
  { to: '/fees', key: 'nav.fees', icon: Wallet, roles: ['Super Admin', 'Accountant'] },
  { to: '/accounts', key: 'nav.accounts', label: 'Family Fees & Wallet', icon: Calculator, roles: ['Super Admin', 'Accountant'] },
  { to: '/payroll', key: 'nav.payroll', label: 'Salary & Loans', icon: Banknote, roles: ['Super Admin', 'Accountant'] },
  { to: '/expenses', key: 'nav.expenses', icon: TrendingDown, roles: ['Super Admin', 'Accountant'] },
  { to: '/exams', key: 'nav.exams', icon: GraduationCap, roles: ['Super Admin', 'Teacher'] },
  { to: '/print/exam', key: 'nav.printExam', label: 'Admit Cards & Mark Sheets', icon: FileText, roles: ['Super Admin', 'School Director', 'Teacher'] },
  { to: '/diary', key: 'nav.diary', icon: NotebookPen, roles: ['Super Admin', 'Teacher'] },
  { to: '/notices', key: 'nav.notices', icon: Megaphone, roles: ALL },
  { to: '/messages', key: 'nav.messages', label: 'SMS & Notifications', icon: Send, roles: ['Super Admin', 'School Director', 'Accountant', 'Registrar', 'Teacher'] },
  { to: '/cards', key: 'nav.cards', label: 'ID Cards & Certificates', icon: IdCard, roles: ['Super Admin', 'School Director'] },
  { to: '/shop', key: 'nav.shop', label: 'Stock & Point of Sale', icon: Package, roles: ['Super Admin', 'Accountant'] },
  { to: '/transport', key: 'nav.transport', label: 'Transport & Campuses', icon: Bus, roles: ['Super Admin', 'Accountant'] },
  { to: '/reports', key: 'nav.reports', icon: FileBarChart, roles: ['Super Admin', 'School Director', 'Registrar', 'Report Officer', 'EMIS Officer'] },
  { to: '/emis', key: 'nav.emis', icon: Database, roles: ['Super Admin', 'School Director', 'EMIS Officer'] },
  { to: '/notifications', key: 'nav.notifications', icon: Bell, roles: ALL },
  { to: '/audit', key: 'nav.audit', icon: ShieldCheck, roles: ['Super Admin'] },
  { to: '/profile', key: 'nav.profile', icon: UserCircle, roles: ALL },
  { to: '/control-center', key: 'nav.controlCenter', label: 'Control Center', icon: ShieldEllipsis, roles: ['Super Admin'] },
  { to: '/users', key: 'nav.users', label: 'Users & Access', icon: ShieldCheck, roles: ['Super Admin'] },
  { to: '/website', key: 'nav.website', label: 'Website Management', icon: Globe, roles: ['Super Admin'] },
  { to: '/automations', key: 'nav.automations', label: 'Automation Settings', icon: Workflow, roles: ['Super Admin'] },
  { to: '/settings', key: 'nav.settings', icon: Settings, roles: ['Super Admin'] },
];

function Sidebar({ role, name, school, onNavigate }: { role: Role; name: string; school: string; onNavigate?: () => void }) {
  const { t } = useTranslation();
  const path = useRouterState({ select: s => s.location.pathname });
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-4 py-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-sidebar-primary text-white shadow-lg shadow-black/40"><BookOpen className="h-6 w-6" /></div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{school}</div>
          <div className="flex items-center gap-1.5 text-xs opacity-70"><span className="h-2 w-2 rounded-full bg-sidebar-primary" />{ROLE_LABEL[role] ?? role}</div>
        </div>
      </div>
      <div className="px-4 py-2 text-[11px] font-medium uppercase tracking-wider opacity-50">{t('common.mainNav')}</div>
      <nav className="flex-1 overflow-y-auto py-1">
        {NAV.filter(n => roleAllowed(role, n.roles)).map(n => {
          const active = n.to === '/' ? path === '/' : path.startsWith(n.to);
          return (
            <Link key={n.to} to={n.to as '/'} onClick={onNavigate}
              className={cn('mx-2 flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors',
                active ? 'bg-sidebar-primary text-white' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white')}>
              <n.icon className="h-4 w-4 shrink-0" />
              {t(n.key, n.label ?? n.key)}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border px-4 py-3 text-xs opacity-60">{name}</div>
    </div>
  );
}

function StudentSearch() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [debounced] = useDebounce(q, 300);
  const { data = [] } = useQuery({ queryKey: ['students', 'search', debounced], queryFn: () => searchStudents({ data: { q: debounced } }), enabled: debounced.length >= 2 });
  return (
    <div className="relative w-full max-w-xs">
      <div className="flex items-center gap-2 rounded-md bg-white/10 px-3">
        <Search className="h-4 w-4 opacity-70" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('common.search')} className="w-full bg-transparent py-1.5 text-sm text-white placeholder:text-white/60 outline-none" />
      </div>
      {q.length >= 2 && (
        <div className="absolute z-40 mt-1 w-full overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg">
          {data.length === 0 ? <div className="p-3 text-sm text-muted-foreground">—</div> : data.map(s => (
            <Link key={s.id} to="/students/$id" params={{ id: s.id }} onClick={() => setQ('')} className="flex justify-between px-3 py-2 text-sm hover:bg-muted">
              <span>{s.name}</span><span className="text-muted-foreground">#{s.admissionNumber}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function LanguagePicker() {
  const { i18n, t } = useTranslation();
  useEffect(() => applyDir(i18n.language), [i18n.language]);
  return (
    <Select value={i18n.language} onValueChange={setLanguage}>
      <SelectTrigger aria-label={t('common.language')} className="h-8 w-auto gap-1.5 border-white/20 bg-white/10 text-xs text-white"><Languages className="h-3.5 w-3.5" />{LANGUAGES.find(l => l.code === i18n.language)?.label ?? 'English'}</SelectTrigger>
      <SelectContent>{LANGUAGES.map(l => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export const notificationsQuery = { queryKey: ['notifications'], queryFn: () => listMyNotifications(), refetchInterval: 60_000 };

function Bellbox() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data = [] } = useQuery(notificationsQuery);
  const unread = data.filter(n => !n.read);
  const mark = useMutation({ mutationFn: (ids: string[]) => markNotificationsRead({ data: { ids } }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  return (
    <Popover>
      <PopoverTrigger className="relative rounded-md p-1.5 hover:bg-white/10" aria-label={t('nav.notifications')}>
        <Bell className="h-5 w-5" />
        {unread.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-primary">{unread.length}</span>}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2 text-sm font-semibold">{t('nav.notifications')}
          {unread.length > 0 && <button className="text-xs font-normal text-primary" onClick={() => mark.mutate(unread.slice(0, 100).map(n => n.id))}>{t('common.markAllRead')}</button>}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {data.length === 0 && <p className="p-4 text-sm text-muted-foreground">{t('common.none')}</p>}
          {data.slice(0, 15).map(n => (
            <Link key={n.id} to={(n.link.split('#')[0] || '/notifications') as '/'} onClick={() => !n.read && mark.mutate([n.id])} className={cn('block border-b px-3 py-2 text-sm hover:bg-muted', !n.read && 'bg-primary/5')}>
              <div className="flex items-center gap-2 font-medium">{!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}{n.title}</div>
              <div className="text-xs text-muted-foreground">{n.message}</div>
            </Link>
          ))}
        </div>
        <Link to="/notifications" className="block px-3 py-2 text-center text-xs text-primary hover:bg-muted">{t('nav.notifications')} →</Link>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ role, name, photo, session, school, children }: { role: Role; name: string; photo: string | null; session: string; school: string; children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 lg:block"><Sidebar role={role} name={name} school={school} /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 border-0 p-0"><Sidebar role={role} name={name} school={school} onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 bg-[hsl(var(--topbar))] px-4 text-white shadow">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          {!roleAllowed(role, ['Teacher']) && <StudentSearch />}
          <span className="hidden rounded-md bg-primary px-3 py-1 text-xs font-medium md:inline-flex">{session}</span>
          <div className="ms-auto flex items-center gap-3 text-sm">
            <TopbarCounters role={role} />
            <LanguagePicker />
            <Bellbox />
            <Link to="/profile" className="hidden items-center gap-2 sm:flex"><Avatar name={name} photo={photo} className="h-7 w-7" />{name}</Link>
            <button onClick={() => logout()} className="flex items-center gap-1.5 hover:opacity-80"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">{t('common.logout')}</span></button>
          </div>
        </header>
        <QuickActions role={role} />
        <main className="print-area flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
