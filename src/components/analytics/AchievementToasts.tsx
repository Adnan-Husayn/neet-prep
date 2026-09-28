/**
 * Subtle achievement-unlock toasts (spec Section 21). Fixed bottom-right,
 * auto-dismiss after 6s, respects reduced motion, screen-reader announced.
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, X, Flame, Target, Book, Brain, Sparkles, Zap } from 'lucide-react';
import { useAnalytics } from '@/store/analytics';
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

export default function AchievementToasts() {
  const recentUnlocks = useAnalytics((s) => s.recentUnlocks);
  const dismissUnlock = useAnalytics((s) => s.dismissUnlock);
  const navigate = useNavigate();

  useEffect(() => {
    if (recentUnlocks.length === 0) return;
    const timers = recentUnlocks.map((u) => setTimeout(() => dismissUnlock(u.id), 6000));
    return () => timers.forEach(clearTimeout);
  }, [recentUnlocks, dismissUnlock]);

  if (recentUnlocks.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 right-4 z-[70] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 lg:bottom-6"
    >
      {recentUnlocks.map((u) => {
        const Icon = ICONS[u.icon] ?? Trophy;
        return (
          <div
            key={u.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-card p-3 shadow-lg',
              'motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200',
            )}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <button
              type="button"
              onClick={() => {
                dismissUnlock(u.id);
                navigate('/analytics');
              }}
              className="min-w-0 flex-1 text-left"
            >
              <span className="block text-sm font-semibold">Achievement unlocked</span>
              <span className="block truncate text-sm text-muted-foreground">{u.name}</span>
            </button>
            <button
              type="button"
              aria-label={`Dismiss ${u.name} notification`}
              onClick={() => dismissUnlock(u.id)}
              className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
