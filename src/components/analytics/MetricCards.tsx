/**
 * Analytics metric cards (spec Section 18). All values come from stored
 * data; nulls render as an em dash, never as invented zeros.
 */
import { Card, CardContent } from '@/components/ui/card';
import type { AnalyticsMetrics } from '@/lib/analytics';
import { cn } from '@/lib/utils';

function fmtTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export default function MetricCards({ metrics }: { metrics: AnalyticsMetrics | null }) {
  const cards: Array<{ label: string; value: string; sub?: string }> = metrics
    ? [
        { label: 'Questions solved', value: metrics.questionsSolved.toLocaleString() },
        {
          label: 'Accuracy',
          value: metrics.accuracy === null ? '—' : `${Math.round(metrics.accuracy * 100)}%`,
        },
        { label: 'Study time', value: fmtTime(metrics.studyTimeSec) },
        { label: 'PYQs completed', value: metrics.pyqsCompleted.toLocaleString() },
        { label: 'Mock tests taken', value: metrics.mocksTaken.toLocaleString() },
        {
          label: 'Average mock score',
          value: metrics.avgMockScore === null ? '—' : Math.round(metrics.avgMockScore).toLocaleString(),
        },
        {
          label: 'Avg time / question',
          value:
            metrics.avgTimePerQuestionSec === null
              ? '—'
              : `${Math.round(metrics.avgTimePerQuestionSec)}s`,
        },
        { label: 'Current streak', value: `${metrics.currentStreak}d` },
        { label: 'Longest streak', value: `${metrics.longestStreak}d` },
      ]
    : [];

  if (!metrics) return null;

  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9')}>
      {cards.map((c) => (
        <Card key={c.label} className="overflow-hidden">
          <CardContent className="p-3 sm:p-4">
            <p className="truncate text-2xl font-bold tracking-tight">{c.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{c.label}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
