import { Flame, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { StreakState } from '@/types/activity';
import { useSettings } from '@/store/settings';

/** Streak card: current, longest, days studied this week, weekly goal (spec Sections 4, 20). */
export default function StreakCard({
  streak,
  daysThisWeek,
}: {
  streak: StreakState | null;
  daysThisWeek: number;
}) {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const weeklyGoal = settings?.weeklyStudyDays ?? 5;

  const setGoal = (next: number) => {
    const clamped = Math.min(7, Math.max(1, next));
    void update({ weeklyStudyDays: clamped });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Flame className="h-5 w-5 text-orange-500" aria-hidden="true" />
          Study streak
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-baseline gap-6">
          <div>
            <p className="text-3xl font-bold tracking-tight">{streak?.current ?? 0}</p>
            <p className="text-xs text-muted-foreground">day{streak?.current === 1 ? '' : 's'} now</p>
          </div>
          <div>
            <p className="text-xl font-semibold">{streak?.longest ?? 0}</p>
            <p className="text-xs text-muted-foreground">longest</p>
          </div>
          {(streak?.freezesAvailable ?? 0) > 0 && (
            <div>
              <p className="text-xl font-semibold">{streak?.freezesAvailable}</p>
              <p className="text-xs text-muted-foreground">freeze{streak?.freezesAvailable === 1 ? '' : 's'} left</p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm">
              <span className="font-semibold">{daysThisWeek}</span>
              <span className="text-muted-foreground"> of {weeklyGoal} days this week</span>
            </p>
            <div className="flex items-center gap-1" role="group" aria-label="Weekly goal">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setGoal(weeklyGoal - 1)}
                aria-label="Decrease weekly goal"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setGoal(weeklyGoal + 1)}
                aria-label="Increase weekly goal"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <Progress value={Math.min(100, (daysThisWeek / weeklyGoal) * 100)} aria-label="Weekly goal progress" />
          {daysThisWeek >= weeklyGoal && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Weekly goal met — nicely done.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
