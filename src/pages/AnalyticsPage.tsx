/**
 * Analytics page (spec Sections 18–21): metrics, Recharts charts, heatmap,
 * streak, weak topics, and achievements. Everything derives from stored
 * data; every chart has a proper empty state.
 */
import { useEffect } from 'react';
import { BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalytics } from '@/store/analytics';
import { ANALYTICS_RANGES, type AnalyticsRange } from '@/lib/analytics';
import { daysStudiedThisWeek } from '@/lib/dashboard';
import MetricCards from '@/components/analytics/MetricCards';
import {
  AccuracyChart,
  ChapterBars,
  DifficultyChart,
  MockTrend,
  QuestionsChart,
  SubjectRadar,
} from '@/components/analytics/AnalyticsCharts';
import AchievementsList from '@/components/analytics/AchievementsList';
import StudyHeatmap from '@/components/dashboard/StudyHeatmap';
import StreakCard from '@/components/dashboard/StreakCard';
import WeakAreasPanel from '@/components/dashboard/WeakAreasPanel';
import { cn } from '@/lib/utils';

export default function AnalyticsPage() {
  const loaded = useAnalytics((s) => s.loaded);
  const range = useAnalytics((s) => s.range);
  const load = useAnalytics((s) => s.load);
  const setRange = useAnalytics((s) => s.setRange);

  useEffect(() => {
    if (!loaded) void load();
  }, [loaded, load]);

  const metrics = useAnalytics((s) => s.metrics);
  const accuracySeries = useAnalytics((s) => s.accuracySeries);
  const questionsSeries = useAnalytics((s) => s.questionsSeries);
  const subjects = useAnalytics((s) => s.subjects);
  const chapters = useAnalytics((s) => s.chapters);
  const difficulties = useAnalytics((s) => s.difficulties);
  const mocks = useAnalytics((s) => s.mocks);
  const weakTopics = useAnalytics((s) => s.weakTopics);
  const streak = useAnalytics((s) => s.streak);
  const heatmapStats = useAnalytics((s) => s.heatmapStats);
  const achievements = useAnalytics((s) => s.achievements);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 pt-4 sm:px-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-10 pt-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        </div>
        <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Date range">
          {ANALYTICS_RANGES.map((r) => (
            <Button
              key={r.id}
              variant={range === r.id ? 'secondary' : 'ghost'}
              size="sm"
              className={cn('h-7 text-xs', range === r.id && 'font-semibold')}
              onClick={() => void setRange(r.id as AnalyticsRange)}
              aria-pressed={range === r.id}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      <MetricCards metrics={metrics} />

      <div className="grid gap-4 lg:grid-cols-2">
        <AccuracyChart series={accuracySeries} />
        <QuestionsChart series={questionsSeries} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SubjectRadar subjects={subjects} />
        <DifficultyChart difficulties={difficulties} />
      </div>

      <ChapterBars chapters={chapters} />
      <MockTrend mocks={mocks} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <StreakCard streak={streak} daysThisWeek={daysStudiedThisWeek(heatmapStats)} />
          {(!streak || streak.current === 0) && (
            <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground" role="status">
              Welcome back. Every day is a fresh start — a short session today is all it takes to
              begin again.
            </p>
          )}
        </div>
        <WeakAreasPanel topics={weakTopics} />
      </div>

      <StudyHeatmap stats={heatmapStats} />
      <AchievementsList achievements={achievements} />
    </div>
  );
}
