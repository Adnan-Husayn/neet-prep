/**
 * Achievements list (spec Section 21). Lives under Analytics, never on the
 * dashboard. Locked achievements show as dimmed with a lock icon —
 * progress is real, not gamified noise.
 */
import { Trophy, Lock, Flame, Target, Book, Brain, Sparkles, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Achievement } from '@/types/achievements';
import { cn } from '@/lib/utils';

const ICONS = {
  flame: Flame,
  target: Target,
  book: Book,
  brain: Brain,
  trophy: Trophy,
  sparkles: Sparkles,
  zap: Zap,
} as const;

export default function AchievementsList({ achievements }: { achievements: Achievement[] }) {
  const unlocked = achievements.filter((a) => a.unlockedAt).length;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Achievements
          <span className="text-sm font-normal text-muted-foreground">
            {unlocked} of {achievements.length} unlocked
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {achievements.length === 0 ? (
          <p className="text-sm text-muted-foreground" role="status">
            Achievements will appear here as you study.
          </p>
        ) : (
          <ul className="space-y-2">
            {achievements.map((a) => {
              const Icon = ICONS[a.icon] ?? Trophy;
              const isUnlocked = a.unlockedAt !== null;
              return (
                <li
                  key={a.id}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border border-border p-3',
                    !isUnlocked && 'opacity-60',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                      isUnlocked
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {isUnlocked ? (
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.description}</p>
                  </div>
                  {isUnlocked && a.unlockedAt && (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {new Date(a.unlockedAt).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
