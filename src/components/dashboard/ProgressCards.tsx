import { BookOpenCheck, Clock3, ListChecks, Target, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { TodayCards } from '@/store/dashboard';
import { cn } from '@/lib/utils';

function pctOf(value: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.round((value / goal) * 100));
}

/** Today's Progress cards — every number comes from stored data (spec Section 4). */
export default function ProgressCards({ cards }: { cards: TodayCards }) {
  const TrendIcon = cards.trendArrow === 'up' ? TrendingUp : cards.trendArrow === 'down' ? TrendingDown : Minus;
  const trendLabel =
    cards.trendArrow === 'up' ? 'Trending up vs last week' : cards.trendArrow === 'down' ? 'Trending down vs last week' : 'Steady vs last week';

  const items = [
    {
      icon: Clock3,
      label: 'Study time',
      value: `${cards.studyMinToday} min`,
      sub: cards.studyMinGoal > 0 ? `of ${cards.studyMinGoal} min goal` : 'No daily goal set',
      progress: pctOf(cards.studyMinToday, cards.studyMinGoal),
    },
    {
      icon: Target,
      label: 'Questions',
      value: `${cards.questionsToday}`,
      sub: cards.questionsGoal > 0 ? `of ${cards.questionsGoal} goal` : 'No daily goal set',
      progress: pctOf(cards.questionsToday, cards.questionsGoal),
    },
    {
      icon: BookOpenCheck,
      label: 'Revision',
      value: `${cards.revisionsToday}`,
      sub: `${cards.revisionsPlanned} planned today`,
      progress: cards.revisionsPlanned > 0 ? pctOf(cards.revisionsToday, cards.revisionsPlanned) : 0,
    },
    {
      icon: ListChecks,
      label: 'Mock tests',
      value: `${cards.mocksDone}`,
      sub: `${cards.mocksPlanned} planned / in progress`,
      progress: null as number | null,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <item.icon className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-medium">{item.label}</span>
            </div>
            <p className="text-2xl font-bold tracking-tight">{item.value}</p>
            <p className="text-xs text-muted-foreground">{item.sub}</p>
            {item.progress !== null && <Progress value={item.progress} aria-label={`${item.label} progress`} />}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Target className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">Accuracy</span>
          </div>
          <p className="text-2xl font-bold tracking-tight">
            {cards.accuracyToday === null ? '—' : `${cards.accuracyToday}%`}
          </p>
          <p className={cn('flex items-center gap-1 text-xs text-muted-foreground')}>
            <TrendIcon
              className={cn(
                'h-3.5 w-3.5',
                cards.trendArrow === 'up' && 'text-emerald-600 dark:text-emerald-400',
                cards.trendArrow === 'down' && 'text-rose-600 dark:text-rose-400',
              )}
              aria-hidden="true"
            />
            {cards.accuracyToday === null ? 'No questions today yet' : trendLabel}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
