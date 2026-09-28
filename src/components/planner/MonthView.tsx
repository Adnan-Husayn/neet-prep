import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { buildDayDetail, buildMonthGrid, type DayDetail } from '@/lib/calendar';
import { type HeatmapMetric } from '@/lib/dashboard';
import { toLocalDateKey } from '@/lib/time';
import { usePlanner } from '@/store/planner';
import { db } from '@/db/database';
import type { Attempt, DailyStat } from '@/types/activity';
import type { Question } from '@/types/content';
import { AddTask } from './AddTask';
import { TaskRow } from './TaskRow';
import { cn } from '@/lib/utils';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const INTENSITY_STYLE = [
  'bg-muted/40 text-muted-foreground',
  'bg-emerald-200/60 dark:bg-emerald-900/50',
  'bg-emerald-300/80 dark:bg-emerald-800/60',
  'bg-emerald-500/80 dark:bg-emerald-700/70',
  'bg-emerald-600 dark:bg-emerald-600',
] as const;

const METRIC_LABEL: Record<HeatmapMetric, string> = {
  questions: 'Questions',
  minutes: 'Study time',
  tests: 'Tests',
};

export function MonthView() {
  const tasks = usePlanner((s) => s.tasks);
  const today = toLocalDateKey();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [metric, setMetric] = useState<HeatmapMetric>('questions');
  const [stats, setStats] = useState<DailyStat[]>([]);
  const [selected, setSelected] = useState<string>(today);
  const [detail, setDetail] = useState<DayDetail | null>(null);

  useEffect(() => {
    let alive = true;
    db.dailyStats
      .toArray()
      .then((rows) => {
        if (alive) setStats(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const weeks = useMemo(() => buildMonthGrid(year, month, stats, tasks, metric), [year, month, stats, tasks, metric]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [attempts, questions, revisionLogs, mocks] = await Promise.all([
          db.attempts.toArray(),
          db.questions.toArray(),
          db.revisionLogs.toArray(),
          db.mocks.toArray(),
        ]);
        const qById = new Map<string, Question>(questions.map((q) => [q.id, q]));
        const meta = attempts.map((a: Attempt) => ({
          timestamp: a.timestamp,
          correct: a.correct,
          chapter: qById.get(a.questionId)?.chapter ?? 'Unknown',
        }));
        if (alive) setDetail(buildDayDetail(selected, { stats, attempts: meta, revisionLogs, mocks, tasks }));
      } catch {
        if (alive) setDetail(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [selected, stats, tasks]);

  const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const selectedTasks = tasks.filter((t) => t.date === selected);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <h2 className="text-lg font-semibold">{monthLabel}</h2>
        <Button variant="outline" size="icon" aria-label="Next month" onClick={() => shiftMonth(1)}>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="calendar-metric" className="text-sm text-muted-foreground">
          Intensity
        </label>
        <Select value={metric} onValueChange={(v) => setMetric(v as HeatmapMetric)}>
          <SelectTrigger id="calendar-metric" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(METRIC_LABEL) as HeatmapMetric[]).map((m) => (
              <SelectItem key={m} value={m}>
                {METRIC_LABEL[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`${monthLabel} activity calendar`}>
            {DAY_NAMES.map((d) => (
              <div key={d} className="pb-1 text-center text-[11px] font-semibold uppercase text-muted-foreground">
                {d}
              </div>
            ))}
            {weeks.flat().map((cell) => {
              const isSelected = cell.date === selected;
              const isToday = cell.date === today;
              return (
                <button
                  key={cell.date}
                  type="button"
                  role="gridcell"
                  aria-label={`${cell.date}: ${cell.value} ${METRIC_LABEL[metric].toLowerCase()}${cell.hasTasks ? `, ${cell.tasksDone} of ${cell.tasksTotal} tasks done` : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelected(cell.date)}
                  className={cn(
                    'relative flex aspect-square flex-col items-center justify-center rounded-md text-xs transition-transform',
                    INTENSITY_STYLE[cell.intensity],
                    !cell.inMonth && 'opacity-40',
                    isSelected && 'outline-2 outline-offset-1 outline-ring',
                    'hover:scale-105 focus-visible:outline-2 focus-visible:outline-ring',
                  )}
                >
                  <span className={cn('font-semibold tabular-nums', isToday && 'underline underline-offset-2')}>
                    {new Date(`${cell.date}T12:00:00`).getDate()}
                  </span>
                  {cell.hasTasks && (
                    <span
                      className="absolute bottom-1 h-1 w-1 rounded-full bg-current"
                      aria-hidden="true"
                      title={`${cell.tasksDone}/${cell.tasksTotal} tasks done`}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Less</span>
            {INTENSITY_STYLE.map((cls, i) => (
              <span key={i} className={cn('h-3 w-3 rounded-sm', cls)} aria-hidden="true" />
            ))}
            <span>More</span>
            <span className="ml-2">· dot = has tasks · underlined = today</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base capitalize">
            {new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {detail ? (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Study time</dt>
                <dd className="text-lg font-bold tabular-nums">{Math.round(detail.studyTimeSec / 60)} min</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Questions</dt>
                <dd className="text-lg font-bold tabular-nums">{detail.questions}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Accuracy</dt>
                <dd className="text-lg font-bold tabular-nums">
                  {detail.accuracy === null ? '—' : `${Math.round(detail.accuracy * 100)}%`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Tests taken</dt>
                <dd className="text-lg font-bold tabular-nums">{detail.testsTaken}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Tasks completed</dt>
                <dd className="text-lg font-bold tabular-nums">
                  {detail.tasksCompleted}/{detail.tasksTotal}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs text-muted-foreground">Topics studied</dt>
                <dd className="text-sm">
                  {detail.topicsStudied.length === 0 ? '—' : detail.topicsStudied.slice(0, 4).join(', ')}
                  {detail.topicsStudied.length > 4 && ` +${detail.topicsStudied.length - 4} more`}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Loading day details…</p>
          )}

          <div className="space-y-2 border-t border-border pt-4">
            <AddTask date={selected} compact />
            {selectedTasks.length > 0 && (
              <ul className="space-y-2">
                {selectedTasks.map((t) => (
                  <TaskRow key={t.id} task={t} />
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
