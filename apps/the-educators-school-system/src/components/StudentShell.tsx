import { useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Award, BookImage, CalendarCheck, ClipboardList, FileText, FolderKanban, GraduationCap, LogOut, Megaphone, Menu, User, Users, BookOpen } from 'lucide-react';
import { logout } from 'zitejs/auth';
import { Sheet, SheetContent } from '@project/components/ui/sheet';
import { cn } from '@project/components/lib/utils';
import { Avatar } from './kit';

export const PORTAL_NAV = [
  { to: '/portal', label: 'My Profile', icon: User },
  { to: '/portal/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/portal/group', label: 'My Group', icon: Users },
  { to: '/portal/tasks', label: 'My Tasks', icon: ClipboardList },
  { to: '/portal/project', label: 'Project', icon: FolderKanban },
  { to: '/portal/grades', label: 'My Grade', icon: GraduationCap },
  { to: '/portal/exams', label: 'Exams', icon: FileText },
  { to: '/portal/attendance', label: 'My Attendance', icon: CalendarCheck },
  { to: '/portal/yearbook', label: 'Yearbook', icon: BookImage },
  { to: '/portal/certificates', label: 'Certificate', icon: Award },
] as const;

export type PortalNavItem = { to: string; label: string; icon: typeof User };

function Nav({ name, school, nav, title, home, top, onNavigate }: { name: string; school: string; nav: readonly PortalNavItem[]; title: string; home: string; top?: ReactNode; onNavigate?: () => void }) {
  const path = useRouterState({ select: s => s.location.pathname });
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-sidebar-primary text-white shadow-lg shadow-black/40"><BookOpen className="h-6 w-6" /></div>
        <div className="min-w-0">
          <div className="text-[11px] opacity-60">{school}</div>
          <div className="truncate text-sm font-semibold">{title}</div>
          <div className="truncate text-xs opacity-70">{name}</div>
        </div>
      </div>
      {top}
      <div className="px-4 pb-2 pt-4 text-[11px] font-medium uppercase tracking-wider opacity-50">Navigation</div>
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
        {nav.map(n => {
          const active = n.to === home ? path === home || path === `${home}/` : path.startsWith(n.to);
          return (
            <Link key={n.to} to={n.to as '/'} onClick={onNavigate}
              className={cn('flex items-center gap-3 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors',
                active ? 'border-transparent bg-sidebar-primary text-white' : 'border-sidebar-border text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-white')}>
              <n.icon className="h-4 w-4 shrink-0" />{n.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <button onClick={() => logout()} className="flex w-full items-center gap-3 rounded-full border border-sidebar-border px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-sidebar-accent">
          <LogOut className="h-4 w-4" />Logout
        </button>
      </div>
    </div>
  );
}

export function StudentShell(props: { name: string; photo: string | null; school: string; children: ReactNode }) {
  return <PortalShell {...props} nav={PORTAL_NAV} title="Student Portal" home="/portal" who="Student" />;
}

export function PortalShell({ name, photo, school, children, nav, title, home, who, top }: { name: string; photo: string | null; school: string; children: ReactNode; nav: readonly PortalNavItem[]; title: string; home: string; who: string; top?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: s => s.location.pathname });
  const current = [...nav].reverse().find(n => (n.to === home ? path === home || path === `${home}/` : path.startsWith(n.to)));
  const navProps = { name, school, nav, title, home, top };
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 lg:block"><Nav {...navProps} /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 border-0 p-0"><Nav {...navProps} onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card px-4">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div><div className="text-[11px] text-muted-foreground">{who}</div><div className="text-sm font-semibold">{current?.label ?? 'Portal'}</div></div>
          <div className="ms-auto flex items-center gap-2 rounded-full border bg-background py-1 pe-3 ps-1 text-sm"><Avatar name={name} photo={photo} className="h-7 w-7" />{who}</div>
        </header>
        <main className="print-area flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

export function PortalTitle({ eyebrow, title, sub, icon: Icon, children }: { eyebrow?: string; title: string; sub?: string; icon?: typeof User; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{Icon && <Icon className="h-3.5 w-3.5" />}{eyebrow}</div>}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-xl border bg-card p-4 shadow-sm', className)}>{children}</div>;
}
