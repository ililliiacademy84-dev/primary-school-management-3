import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Banknote, Check, CircleCheck, Frown, Smile, ThumbsUp, User, Users, UsersRound, X } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { dateLabel, num } from '../../lib/util';
import { Avatar, Panel } from '../kit';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function IncomeChart({ data }: { data: { month: number; income: number; expense: number }[] }) {
  const rows = data.map(d => ({ ...d, name: MONTHS[d.month - 1] }));
  return (
    <Panel title="Monthly Income & Expense Overview">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ left: -10, right: 4, top: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" fontSize={11} tickLine={false} />
            <YAxis fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v: number) => num(v)} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="income" name="Income" fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
            <Bar dataKey="expense" name="Expenses" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

export function LatestAdmissions({ items }: { items: { id: string; name: string; date: string | null; photo: string | null }[] }) {
  return (
    <Panel title="Latest Admissions">
      <div className="grid grid-cols-3 gap-2">
        {items.slice(0, 6).map(s => (
          <Link key={s.id} to="/students/$id" params={{ id: s.id }} className="flex flex-col items-center rounded-md border bg-muted/50 p-2 text-center transition-colors hover:bg-muted">
            <Avatar name={s.name} photo={s.photo} className="h-14 w-14 text-base" />
            <div className="mt-1 line-clamp-1 text-xs font-medium">{s.name}</div>
            <span className="mt-1 rounded bg-tile-red px-1.5 text-[10px] text-white">{dateLabel(s.date)}</span>
          </Link>
        ))}
      </div>
    </Panel>
  );
}

export function StaffAttendanceCard({ present, absent, leave }: { present: number; absent: number; leave: number }) {
  return (
    <Panel title="Staff Attendance Overview">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-tile-green p-5 text-center text-white"><Smile className="mx-auto h-8 w-8" /><div className="mt-2 text-3xl font-bold">{present}</div><div className="text-sm">Total present today</div></div>
        <div className="rounded-lg bg-tile-red p-5 text-center text-white"><Frown className="mx-auto h-8 w-8" /><div className="mt-2 text-3xl font-bold">{absent}</div><div className="text-sm">Total absent today</div></div>
        <div className="col-span-2 rounded-lg bg-tile-orange p-3 text-center text-sm font-medium text-white">{leave} on leave today</div>
      </div>
    </Panel>
  );
}

type People = { students: number; boys: number; girls: number; families: number; staff: number; staffMale: number; staffFemale: number; presentToday: number };
export function PeopleCards({ people }: { people: People }) {
  const pct = people.students ? Math.round((people.presentToday / people.students) * 100) : 0;
  const cards = [
    { icon: User, color: 'bg-tile-green', title: 'Total Students', value: people.students, sub: `Boys: ${people.boys}   Girls: ${people.girls}` },
    { icon: Users, color: 'bg-tile-red', title: 'Families', value: people.families, sub: 'Registered guardians' },
    { icon: UsersRound, color: 'bg-tile-cyan', title: 'Staff', value: people.staff, sub: `Male: ${people.staffMale}   Female: ${people.staffFemale}` },
    { icon: ThumbsUp, color: 'bg-tile-blue', title: 'Present Students Today', value: people.presentToday, sub: `Attendance Percentage: ${pct}%` },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(c => (
        <div key={c.title} className={`flex overflow-hidden rounded-lg text-white shadow-md ${c.color}`}>
          <div className="flex w-20 items-center justify-center bg-black/15"><c.icon className="h-9 w-9" /></div>
          <div className="flex-1 p-3">
            <div className="text-xs font-medium uppercase">{c.title}</div>
            <div className="text-xl font-bold">{c.value}</div>
            <div className="my-1 h-0.5 w-2/3 bg-white/60" />
            <div className="whitespace-pre text-xs">{c.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

type ClassRow = { id: string; name: string; present: number; absent: number; leave: number; expected: number; paid: number };
const Pill = ({ c, icon: I, v }: { c: string; icon: typeof Check; v: number }) => (
  <span className={`inline-flex min-w-[76px] items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white ${c}`}><I className="h-3 w-3" />{num(v)}</span>
);
export function ClassSummary({ rows }: { rows: ClassRow[] }) {
  const t = rows.reduce((a, r) => ({ present: a.present + r.present, absent: a.absent + r.absent, leave: a.leave + r.leave, expected: a.expected + r.expected, paid: a.paid + r.paid }), { present: 0, absent: 0, leave: 0, expected: 0, paid: 0 });
  return (
    <div className="overflow-x-auto rounded-lg border bg-card shadow-sm">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-7 bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
          <span>Class</span><span>Present Today</span><span>Absent Today</span><span>On Leave</span><span>Expected (month)</span><span>Paid Amount</span><span>Balance</span>
        </div>
        {rows.map(r => (
          <div key={r.id} className="grid grid-cols-7 items-center border-b px-4 py-2 text-sm">
            <span className="font-semibold">{r.name}</span>
            <span><Pill c="bg-tile-green" icon={CircleCheck} v={r.present} /></span>
            <span><Pill c="bg-tile-blue" icon={X} v={r.absent} /></span>
            <span><Pill c="bg-tile-orange" icon={Banknote} v={r.leave} /></span>
            <span><Pill c="bg-tile-red" icon={Banknote} v={r.expected} /></span>
            <span><Pill c="bg-tile-green" icon={Check} v={r.paid} /></span>
            <span><Pill c="bg-tile-teal" icon={Check} v={Math.max(r.expected - r.paid, 0)} /></span>
          </div>
        ))}
        <div className="grid grid-cols-7 px-4 py-2 text-sm font-semibold text-muted-foreground">
          <span>* Total *</span><span>{t.present}</span><span>{t.absent}</span><span>{t.leave}</span><span>{num(t.expected)}</span><span>{num(t.paid)}</span><span>{num(Math.max(t.expected - t.paid, 0))}</span>
        </div>
      </div>
    </div>
  );
}
