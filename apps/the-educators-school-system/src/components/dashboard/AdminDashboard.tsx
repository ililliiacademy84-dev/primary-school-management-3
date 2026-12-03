import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Banknote, CalendarCheck, CalendarRange, CreditCard, Eye, GraduationCap, Megaphone, NotebookPen, PieChart, Plus, Receipt,
  TrendingDown, TrendingUp, UserPlus, Users, UsersRound, Wallet,
} from 'lucide-react';
import { Skeleton } from '@project/components/ui/skeleton';
import { getAdminDashboard } from '../../lib/dashboard.functions';
import { num } from '../../lib/util';
import { PageHeader, StatTile, TILE_BG, type TileColor } from '../kit';
import { IncomeChart, LatestAdmissions, PeopleCards, StaffAttendanceCard, ClassSummary } from './AdminPanels';

const QUICK: { to: string; icon: typeof Plus; color: TileColor; label: string }[] = [
  { to: '/admissions', icon: UserPlus, color: 'teal', label: 'Admit student' },
  { to: '/fees', icon: Banknote, color: 'red', label: 'Fee payment' },
  { to: '/attendance', icon: CalendarCheck, color: 'green', label: 'Attendance' },
  { to: '/students', icon: Users, color: 'cyan', label: 'Students' },
  { to: '/fees', icon: Receipt, color: 'orange', label: 'Vouchers' },
  { to: '/expenses', icon: TrendingDown, color: 'gray', label: 'Expenses' },
  { to: '/exams', icon: GraduationCap, color: 'blue', label: 'Exams' },
  { to: '/staff', icon: UsersRound, color: 'pink', label: 'Staff' },
  { to: '/diary', icon: NotebookPen, color: 'orange', label: 'Diary' },
  { to: '/notices', icon: Megaphone, color: 'green', label: 'Notices' },
];

export const adminDashQuery = { queryKey: ['dashboard', 'admin'], queryFn: () => getAdminDashboard() };

export function AdminDashboard({ session }: { session: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => setShow(localStorage.getItem('dash-details') !== 'hidden'), []);
  const toggle = () => { localStorage.setItem('dash-details', show ? 'hidden' : 'shown'); setShow(!show); };
  const { data } = useQuery(adminDashQuery);
  return (
    <div className="space-y-5">
      <PageHeader title="Admin Dashboard" icon={PieChart}>
        <button onClick={toggle} className="flex items-center gap-1.5 text-sm font-medium text-primary"><Eye className="h-4 w-4" />Show/Hide Details</button>
      </PageHeader>
      {show && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          {!data ? <TilesSkeleton /> : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <StatTile value={num(data.unpaidCount)} label="Unpaid Invoices" color="red" icon={CreditCard} to="/fees" />
              <StatTile value={num(data.unpaidAmount)} label="Unpaid Amount" color="orange" icon={PieChart} to="/fees" />
              <StatTile value={num(data.income.today)} label="Income Today" color="blue" icon={TrendingUp} to="/fees" />
              <StatTile value={num(data.expense.today)} label="Expense Today" color="gray" icon={TrendingDown} to="/expenses" />
              <StatTile value={num(data.income.today - data.expense.today)} label="Profit Today" color="cyan" icon={Wallet} />
              <StatTile value={num(data.income.month)} label="Income This Month" color="green" icon={TrendingUp} to="/fees" />
              <StatTile value={num(data.expense.month)} label="Expense This Month" color="orange" icon={TrendingDown} to="/expenses" />
              <StatTile value={num(data.income.month - data.expense.month)} label="Profit This Month" color="green" icon={Wallet} />
              <StatTile value={num(data.income.year)} label="Income This Year" color="cyan" icon={TrendingUp} />
              <StatTile value={num(data.expense.year)} label="Expense This Year" color="red" icon={TrendingDown} />
              <StatTile value={num(data.income.year - data.expense.year)} label="Profit This Year" color="blue" icon={PieChart} />
              <StatTile value={session} label="Current Session" color="gray" icon={CalendarRange} to="/settings" />
            </div>
          )}
          {data && (
            <div className="grid gap-4 lg:grid-cols-3">
              <IncomeChart data={data.chart} />
              <LatestAdmissions items={data.latest} />
              <StaffAttendanceCard {...data.staffAttendance} />
            </div>
          )}
        </motion.div>
      )}
      {data ? (
        <>
          <PeopleCards people={data.people} />
          <ClassSummary rows={data.classes} />
        </>
      ) : <Skeleton className="h-64 w-full" />}
    </div>
  );
}

function TilesSkeleton() {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>;
}
