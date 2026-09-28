import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePlanner } from '@/store/planner';
import { addDaysToKey, toLocalDateKey } from '@/lib/time';
import { TaskRow } from './TaskRow';
import { cn } from '@/lib/utils';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function WeekView({ weekStart, onWeekChange }: { weekStart: string; onWeekChange: (d: string) => void }) {
  const tasks = usePlanner((s) => s.tasks);
  const today = toLocalDateKey();

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysToKey(weekStart, i)), [weekStart]);
  const weekLabel = useMemo(() => {
    const a = new Date(`${days[0]}T12:00:00`);
    const b = new Date(`${days[6]}T12:00:00`);
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    return `${a.toLocaleDateString(undefined, opts)} – ${b.toLocaleDateString(undefined, { ...opts, year: 'numeric' })}`;
  }, [days]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => onWeekChange(addDaysToKey(weekStart, -7))}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <h2 className="text-lg font-semibold">{weekLabel}</h2>
        <Button variant="outline" size="icon" aria-label="Next week" onClick={() => onWeekChange(addDaysToKey(weekStart, 7))}>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-7">
        {days.map((date, i) => {
          const dayTasks = tasks.filter((t) => t.date === date);
          const done = dayTasks.filter((t) => t.status === 'done').length;
          const isToday = date === today;
          return (
            <Card key={date} className={cn(isToday && 'border-primary')}>
              <CardContent className="space-y-2 p-3">
                <div className="flex items-baseline justify-between">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{DAY_NAMES[i]}</p>
                  <p className={cn('text-sm font-bold tabular-nums', isToday && 'text-primary')}>
                    {new Date(`${date}T12:00:00`).getDate()}
                  </p>
                </div>
                <p className="text-[11px] text-muted-foreground" role="status">
                  {dayTasks.length === 0 ? '—' : `${done}/${dayTasks.length}`}
                </p>
                {dayTasks.length > 0 && (
                  <ul className="space-y-1.5">
                    {dayTasks.slice(0, 4).map((t) => (
                      <TaskRow key={t.id} task={t} compact />
                    ))}
                    {dayTasks.length > 4 && (
                      <li className="text-[11px] text-muted-foreground">+{dayTasks.length - 4} more</li>
                    )}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Tip: use the Day view to add tasks — each day shows up here automatically.
      </p>
    </div>
  );
}
