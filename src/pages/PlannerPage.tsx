/**
 * Planner page (spec Section 25): day, week, and month views for tasks,
 * measurable + manual goals, and a monthly activity calendar (spec
 * Section 23) with per-day details.
 */
import { useEffect, useState } from 'react';
import { usePlanner } from '@/store/planner';
import { addDaysToKey, toLocalDateKey } from '@/lib/time';
import { DayView } from '@/components/planner/DayView';
import { WeekView } from '@/components/planner/WeekView';
import { MonthView } from '@/components/planner/MonthView';
import { GoalsView } from '@/components/planner/GoalsView';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type Tab = 'day' | 'week' | 'month' | 'goals';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'goals', label: 'Goals' },
];

/** Monday of the week containing the given local date key. */
function mondayOf(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00`);
  const offset = (d.getDay() + 6) % 7;
  return addDaysToKey(dateKey, -offset);
}

export default function PlannerPage() {
  const loaded = usePlanner((s) => s.loaded);
  const load = usePlanner((s) => s.load);
  const [tab, setTab] = useState<Tab>('day');
  const [day, setDay] = useState(() => toLocalDateKey());
  const [weekStart, setWeekStart] = useState(() => mondayOf(toLocalDateKey()));

  useEffect(() => {
    void load();
  }, [load]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 pb-10 pt-4 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 pb-10 pt-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Planner</h1>
        <div className="flex gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Planner views">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                'focus-visible:outline-2 focus-visible:outline-ring',
                tab === t.id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'day' && <DayView date={day} onDateChange={setDay} />}
      {tab === 'week' && <WeekView weekStart={weekStart} onWeekChange={setWeekStart} />}
      {tab === 'month' && <MonthView />}
      {tab === 'goals' && <GoalsView />}
    </div>
  );
}
