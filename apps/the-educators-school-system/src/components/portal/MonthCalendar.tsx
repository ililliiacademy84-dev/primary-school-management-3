import { useState } from 'react';
import { addMonths, endOfMonth, format, getDay, startOfMonth } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { Card } from '../StudentShell';
import { toIso } from '../../lib/util';

const DOT: Record<string, string> = { Present: 'bg-tile-green', Late: 'bg-tile-orange', Absent: 'bg-tile-red', Leave: 'bg-tile-blue' };

export function MonthCalendar({ days }: { days: { date: string; status: string }[] }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const byDate = new Map(days.map(d => [d.date.slice(0, 10), d.status]));
  const end = endOfMonth(month).getDate();
  const cells = [...Array(getDay(month)).fill(null), ...Array.from({ length: end }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <div><div className="font-semibold">{format(month, 'MMMM yyyy')}</div><div className="text-xs text-muted-foreground">🟢 Present · 🟠 Late · 🔴 Absent · 🔵 Leave</div></div>
        <div className="flex gap-1"><Button size="icon" variant="outline" onClick={() => setMonth(m => addMonths(m, -1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" onClick={() => setMonth(startOfMonth(new Date()))}>Today</Button><Button size="icon" variant="outline" onClick={() => setMonth(m => addMonths(m, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></Button></div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted-foreground">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d}>{d}</div>)}</div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const st = byDate.get(toIso(d));
          return <div key={i} className={cn('h-14 rounded-lg border p-1.5 text-left text-xs font-semibold sm:h-16', st && `${DOT[st]} border-transparent text-white`)}>{d.getDate()}{st && <div className="mt-1 text-[10px] font-normal">{st}</div>}</div>;
        })}
      </div>
    </Card>
  );
}
