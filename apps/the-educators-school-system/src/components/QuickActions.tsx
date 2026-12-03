import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Plus, Shirt, Check, Users, Banknote, DollarSign, ThumbsUp, Briefcase, PieChart, UsersRound, UserCheck, MessagesSquare, MessageCircle,
  History, Bell, Settings, BookOpen, Pencil, FileText, UserPlus, Mail, Plane, Building2, IdCard,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@project/components/ui/tooltip';
import { cn } from '@project/components/lib/utils';
import { getTopbarCounts } from '../lib/topbar.functions';
import { roleAllowed, type Role } from '../lib/util';

const A: Role[] = ['Super Admin'];
const OFF: Role[] = ['Super Admin', 'Accountant'];
const REG: Role[] = ['Super Admin', 'Accountant', 'Registrar', 'School Director'];
const ACA: Role[] = ['Super Admin', 'School Director', 'Teacher'];
const ANY: Role[] = ['Super Admin', 'Accountant', 'Teacher', 'School Director', 'Registrar', 'Health Officer', 'Report Officer', 'EMIS Officer'];

const ACTIONS: { to: string; label: string; icon: typeof Plus; color: string; roles: Role[] }[] = [
  { to: '/admissions', label: 'Admit student', icon: Plus, color: 'bg-teal-500', roles: REG },
  { to: '/shop', label: 'Uniform & stock sale', icon: Shirt, color: 'bg-rose-500', roles: OFF },
  { to: '/attendance', label: 'Mark attendance', icon: Check, color: 'bg-green-500', roles: ['Super Admin', 'School Director', 'Registrar', 'Teacher'] },
  { to: '/students', label: 'Students', icon: Users, color: 'bg-sky-500', roles: ANY },
  { to: '/fees', label: 'Collect fee', icon: Banknote, color: 'bg-amber-500', roles: OFF },
  { to: '/payroll', label: 'Salaries & loans', icon: DollarSign, color: 'bg-slate-500', roles: OFF },
  { to: '/exams', label: 'Exams & results', icon: ThumbsUp, color: 'bg-teal-600', roles: ['Super Admin', 'Teacher'] },
  { to: '/expenses', label: 'Add expense', icon: Briefcase, color: 'bg-orange-500', roles: OFF },
  { to: '/reports', label: 'Reports', icon: PieChart, color: 'bg-red-500', roles: ['Super Admin', 'School Director', 'Registrar', 'Report Officer', 'EMIS Officer'] },
  { to: '/staff', label: 'Staff', icon: UsersRound, color: 'bg-blue-500', roles: A },
  { to: '/users', label: 'Users & access', icon: UserCheck, color: 'bg-green-600', roles: A },
  { to: '/leave', label: 'Complaints & messages', icon: MessagesSquare, color: 'bg-gray-500', roles: ANY },
  { to: '/messages', label: 'SMS & notifications', icon: MessageCircle, color: 'bg-amber-500', roles: ['Super Admin', 'School Director', 'Accountant', 'Registrar', 'Teacher'] },
  { to: '/audit', label: 'Activity log', icon: History, color: 'bg-teal-500', roles: A },
  { to: '/notices', label: 'Noticeboard', icon: Bell, color: 'bg-green-500', roles: ANY },
  { to: '/settings', label: 'Settings', icon: Settings, color: 'bg-sky-500', roles: A },
  { to: '/learning', label: 'Study materials', icon: BookOpen, color: 'bg-amber-500', roles: ANY },
  { to: '/diary', label: 'Homework diary', icon: Pencil, color: 'bg-rose-500', roles: ['Super Admin', 'Teacher'] },
  { to: '/cards', label: 'ID cards & certificates', icon: IdCard, color: 'bg-indigo-500', roles: ['Super Admin', 'School Director'] },
  { to: '/print/exam', label: 'Admit cards & mark sheets', icon: FileText, color: 'bg-green-500', roles: ACA },
];

export function QuickActions({ role }: { role: Role }) {
  const items = ACTIONS.filter(a => roleAllowed(role, a.roles));
  return (
    <TooltipProvider delayDuration={150}>
      <div className="no-print mx-4 mt-4 flex flex-wrap justify-center gap-1.5 rounded-lg bg-[hsl(var(--topbar))] p-2.5 shadow sm:mx-6">
        {items.map(a => (
          <Tooltip key={a.to}><TooltipTrigger asChild>
            <Link to={a.to as '/'} aria-label={a.label} className={cn('flex h-9 w-11 items-center justify-center rounded-md text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-110', a.color)}>
              <a.icon className="h-4 w-4" />
            </Link>
          </TooltipTrigger><TooltipContent>{a.label}</TooltipContent></Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}

function Badge({ n, color }: { n: number; color: string }) {
  if (!n) return null;
  return <span className={cn('absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white', color)}>{n > 99 ? '99+' : n}</span>;
}

export function TopbarCounters({ role }: { role: Role }) {
  const { data } = useQuery({ queryKey: ['topbar'], queryFn: () => getTopbarCounts(), refetchInterval: 60_000 });
  const icons = [
    { to: '/admissions', label: 'New admission inquiries', icon: UserPlus, n: data?.inquiries ?? 0, color: 'bg-green-600', roles: REG },
    { to: '/leave', label: 'Pending leave requests', icon: Plane, n: data?.leave ?? 0, color: 'bg-purple-600', roles: ANY },
    { to: '/leave', label: 'Open complaints & messages', icon: Mail, n: data?.messages ?? 0, color: 'bg-amber-500', roles: ANY },
    { to: '/notices', label: 'Active notices', icon: FileText, n: data?.notices ?? 0, color: 'bg-red-600', roles: ANY },
  ].filter(i => roleAllowed(role, i.roles));
  return (
    <TooltipProvider delayDuration={150}>
      {!!data?.campuses.length && (
        <span className="hidden items-center gap-1.5 rounded-md bg-white/10 px-3 py-1 text-xs lg:inline-flex"><Building2 className="h-3.5 w-3.5" />{data.campuses[0]}{data.campuses.length > 1 && ` +${data.campuses.length - 1}`}</span>
      )}
      <div className="hidden items-center gap-3 md:flex">
        {icons.map(i => (
          <Tooltip key={i.label}><TooltipTrigger asChild>
            <Link to={i.to as '/'} aria-label={i.label} className="relative rounded-md p-1 hover:bg-white/10"><i.icon className="h-5 w-5" /><Badge n={i.n} color={i.color} /></Link>
          </TooltipTrigger><TooltipContent>{i.label}</TooltipContent></Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
