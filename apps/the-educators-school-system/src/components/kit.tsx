import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowRightCircle, Inbox } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { cn } from '@project/components/lib/utils';

export type TileColor = 'red' | 'orange' | 'blue' | 'gray' | 'cyan' | 'green' | 'teal' | 'pink';
export const TILE_BG: Record<TileColor, string> = {
  red: 'bg-tile-red', orange: 'bg-tile-orange', blue: 'bg-tile-blue', gray: 'bg-tile-gray',
  cyan: 'bg-tile-cyan', green: 'bg-tile-green', teal: 'bg-tile-teal', pink: 'bg-tile-pink',
};

export function StatTile({ value, label, color, icon: Icon, to }: { value: ReactNode; label: string; color: TileColor; icon: LucideIcon; to?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-lg text-white shadow-md', TILE_BG[color])}>
      <Icon className="absolute right-2 top-3 h-16 w-16 opacity-20" strokeWidth={1.5} />
      <div className="px-4 pb-3 pt-3">
        <div className="text-2xl font-bold tracking-tight sm:text-[1.7rem]">{value}</div>
        <div className="text-sm font-medium opacity-95">{label}</div>
      </div>
      {to ? (
        <Link to={to} className="flex items-center justify-center gap-1 bg-black/15 py-1 text-xs font-medium hover:bg-black/25">
          More info <ArrowRightCircle className="h-3 w-3" />
        </Link>
      ) : (
        <div className="h-6 bg-black/15" />
      )}
    </div>
  );
}

export function PageHeader({ title, icon: Icon, children }: { title: string; icon?: LucideIcon; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="flex items-center gap-2 text-xl font-semibold text-foreground sm:text-2xl">
        {Icon && <Icon className="h-5 w-5 text-primary" />}
        {title}
      </h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className, action }: { title: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn('overflow-hidden rounded-lg border border-primary/25 bg-card shadow-sm', className)}>
      <header className="relative bg-primary px-4 py-1.5 text-center text-sm font-semibold text-primary-foreground">
        {title}
        {action && <div className="absolute right-2 top-1/2 -translate-y-1/2">{action}</div>}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

const STATUS_STYLES: Record<string, string> = {
  Paid: 'bg-tile-green', Active: 'bg-tile-green', Present: 'bg-tile-green', Converted: 'bg-tile-green',
  Partial: 'bg-tile-orange', Leave: 'bg-tile-orange', 'Follow Up': 'bg-tile-orange', Late: 'bg-tile-cyan',
  Unpaid: 'bg-tile-red', Absent: 'bg-tile-red', New: 'bg-tile-blue', Deleted: 'bg-tile-gray',
  Transferred: 'bg-tile-gray', Graduated: 'bg-tile-teal', Closed: 'bg-tile-gray',
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn('inline-flex rounded px-2 py-0.5 text-xs font-medium text-white', STATUS_STYLES[status] ?? 'bg-tile-gray')}>{status}</span>;
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
      <Inbox className="h-8 w-8 opacity-50" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function Avatar({ name, photo, className }: { name: string; photo?: string | null; className?: string }) {
  const initials = name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
  return photo ? (
    <img src={photo} alt={name} className={cn('h-8 w-8 rounded-full object-cover', className)} />
  ) : (
    <div className={cn('flex h-8 w-8 items-center justify-center rounded-full bg-tile-cyan text-xs font-semibold text-white', className)}>{initials}</div>
  );
}

export function SimpleRows({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  if (!rows.length) return <Empty text={empty} />;
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-primary text-primary-foreground"><tr>{head.map(h => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t">{r.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
