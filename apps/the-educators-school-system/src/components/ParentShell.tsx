import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { Award, CalendarCheck, ClipboardList, GraduationCap, LayoutDashboard, Megaphone, MessageSquare, UserCircle, Wallet, User } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { PortalShell } from './StudentShell';
import { listMyChildren } from '../lib/parent.functions';

export const childrenQuery = queryOptions({ queryKey: ['parent', 'children'], queryFn: () => listMyChildren() });
export type Child = Awaited<ReturnType<typeof listMyChildren>>[number];

const NAV = [
  { to: '/parent', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/parent/child', label: 'Child Profile', icon: User },
  { to: '/parent/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/parent/grades', label: 'Grades & Results', icon: GraduationCap },
  { to: '/parent/tasks', label: 'Homework & Tasks', icon: ClipboardList },
  { to: '/parent/fees', label: 'Fees & Payments', icon: Wallet },
  { to: '/parent/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/parent/requests', label: 'Messages & Leave', icon: MessageSquare },
  { to: '/parent/certificates', label: 'Certificates', icon: Award },
  { to: '/parent/account', label: 'My Account', icon: UserCircle },
] as const;

const Ctx = createContext<{ childId: string | null; child: Child | null }>({ childId: null, child: null });
/** The child the parent is currently looking at. */
export const useChild = () => useContext(Ctx);

function Picker({ kids, value, onChange }: { kids: Child[]; value: string | null; onChange: (v: string) => void }) {
  if (kids.length < 2) return null;
  return (
    <div className="px-3 pt-3">
      <div className="mb-1 text-[11px] uppercase tracking-wider opacity-50">Viewing child</div>
      <Select value={value ?? undefined} onValueChange={onChange}>
        <SelectTrigger className="border-sidebar-border bg-sidebar-accent text-white"><SelectValue /></SelectTrigger>
        <SelectContent>{kids.map(k => <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

export function ParentShell({ name, school, children }: { name: string; school: string; children: ReactNode }) {
  const { data: kids = [] } = useQuery(childrenQuery);
  const [childId, setChildId] = useState<string | null>(null);
  useEffect(() => {
    if (!kids.length) return;
    const saved = localStorage.getItem('parent-child');
    setChildId(c => (c && kids.some(k => k.id === c)) ? c : kids.find(k => k.id === saved)?.id ?? kids[0].id);
  }, [kids]);
  const choose = (v: string) => { setChildId(v); localStorage.setItem('parent-child', v); };
  const child = kids.find(k => k.id === childId) ?? null;
  return (
    <Ctx.Provider value={{ childId, child }}>
      <PortalShell name={name} photo={null} school={school} nav={NAV} title="Parent Portal" home="/parent" who="Parent" top={<Picker kids={kids} value={childId} onChange={choose} />}>
        {childId ? children : <div className="p-10 text-center text-sm text-muted-foreground">Loading…</div>}
      </PortalShell>
    </Ctx.Provider>
  );
}
