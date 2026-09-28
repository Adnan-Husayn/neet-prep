import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { buildHeatmapDays, heatIntensity, type HeatmapDay, type HeatmapMetric } from '@/lib/dashboard';
import type { DailyStat } from '@/types/activity';
import { useDashboard } from '@/store/dashboard';
import { cn } from '@/lib/utils';

const CELL = ['bg-muted', 'bg-emerald-200 dark:bg-emerald-900', 'bg-emerald-300 dark:bg-emerald-700', 'bg-emerald-400 dark:bg-emerald-500', 'bg-emerald-500 dark:bg-emerald-400'];

const METRIC_LABEL: Record<HeatmapMetric, string> = {
  questions: 'Questions solved',
  minutes: 'Study minutes',
  tests: 'Tests completed',
};

function toWeeks(days: HeatmapDay[]): HeatmapDay[][] {
  const weeks: HeatmapDay[][] = [];
  // Align so columns start on Monday (GitHub style).
  const first = new Date(days[0]!.date + 'T12:00:00');
  const lead = (first.getDay() + 6) % 7;
  const padded: (HeatmapDay | null)[] = [...Array<null>(lead).fill(null), ...days];
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7).filter(Boolean) as HeatmapDay[]);
  return weeks;
}

/** GitHub-style 12-month study heatmap with a switchable metric (spec Section 4). */
export default function StudyHeatmap({ stats }: { stats: DailyStat[] }) {
  const metric = useDashboard((s) => s.heatmapMetric);
  const setMetric = useDashboard((s) => s.setHeatmapMetric);
  const [hovered, setHovered] = useState<HeatmapDay | null>(null);

  const days = useMemo(() => buildHeatmapDays(stats, metric), [stats, metric]);
  const weeks = useMemo(() => toWeeks(days), [days]);
  const max = useMemo(() => Math.max(0, ...days.map((d) => d.value)), [days]);
  const total = useMemo(() => days.reduce((a, d) => a + d.value, 0), [days]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarDays className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Last 12 months
        </CardTitle>
        <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Heatmap metric">
          {(['questions', 'minutes', 'tests'] as HeatmapMetric[]).map((m) => (
            <Button
              key={m}
              variant={metric === m ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => setMetric(m)}
              aria-pressed={metric === m}
            >
              {m === 'questions' ? 'Questions' : m === 'minutes' ? 'Minutes' : 'Tests'}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="overflow-x-auto pb-1" aria-label={`${METRIC_LABEL[metric]} by day, last 12 months`}>
          <div className="flex min-w-max gap-[3px]" role="group" aria-label="Daily activity cells">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    className={cn('h-[11px] w-[11px] rounded-[3px] transition-transform hover:scale-125 focus-visible:scale-125 focus-visible:outline-2 focus-visible:outline-ring', CELL[heatIntensity(day.value, max)])}
                    onMouseEnter={() => setHovered(day)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(day)}
                    onBlur={() => setHovered(null)}
                    aria-label={`${day.date}: ${day.value} ${METRIC_LABEL[metric].toLowerCase()}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span aria-live="polite">
            {hovered ? `${hovered.date}: ${hovered.value} ${METRIC_LABEL[metric].toLowerCase()}` : `${total} total · hover a day for details`}
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            Less
            {CELL.map((c, i) => (
              <span key={i} className={cn('h-[11px] w-[11px] rounded-[3px]', c)} />
            ))}
            More
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
