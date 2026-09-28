import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboard } from '@/store/dashboard';
import GreetingHeader from '@/components/dashboard/GreetingHeader';
import ProgressCards from '@/components/dashboard/ProgressCards';
import StreakCard from '@/components/dashboard/StreakCard';
import StudyHeatmap from '@/components/dashboard/StudyHeatmap';
import WeakAreasPanel from '@/components/dashboard/WeakAreasPanel';
import ImprovementPanel from '@/components/dashboard/ImprovementPanel';
import TodaysPlan from '@/components/dashboard/TodaysPlan';
import DashboardEmptyState from '@/components/dashboard/DashboardEmptyState';

/**
 * Dashboard — answers "What should I study today? Where am I weak?
 * Am I actually improving?" (spec Section 4). All numbers come from
 * stored data; new users get guidance, not zero charts.
 */
export default function DashboardPage() {
  const loaded = useDashboard((s) => s.loaded);
  const load = useDashboard((s) => s.load);
  const hasAnyData = useDashboard((s) => s.hasAnyData);
  const cards = useDashboard((s) => s.cards);
  const streak = useDashboard((s) => s.streak);
  const daysThisWeek = useDashboard((s) => s.daysThisWeek);
  const stats = useDashboard((s) => s.stats);
  const trend = useDashboard((s) => s.trend);
  const weakTopics = useDashboard((s) => s.weakTopics);
  const lastMocks = useDashboard((s) => s.lastMocks);
  const recommendations = useDashboard((s) => s.recommendations);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6" aria-label="Loading dashboard">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-80" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 sm:space-y-6 sm:p-6">
      <GreetingHeader />

      {!hasAnyData && <DashboardEmptyState />}

      <section aria-label="Today's progress">
        <ProgressCards cards={cards} />
      </section>

      <section aria-label="Today's plan">
        <TodaysPlan recommendations={recommendations} />
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <StreakCard streak={streak} daysThisWeek={daysThisWeek} />
        <WeakAreasPanel topics={weakTopics} />
      </div>

      <section aria-label="Study heatmap">
        <StudyHeatmap stats={stats} />
      </section>

      <section aria-label="Improvement">
        <ImprovementPanel trend={trend} lastMocks={lastMocks} />
      </section>
    </div>
  );
}
