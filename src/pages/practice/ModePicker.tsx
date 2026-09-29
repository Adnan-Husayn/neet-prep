import { useEffect, useState } from 'react';
import {
  BookOpen, Bookmark, FileCheck2, Gauge, SlidersHorizontal, Timer, TriangleAlert, Zap,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/db/database';
import { detectWeakTopics } from '@/lib/weakTopics';
import { MODE_META, type SessionMode } from '@/lib/questionEngine';
import { isMistakeDue, nextMistakeDue } from '@/lib/srs';
import { toLocalDateKey } from '@/lib/time';
import { usePractice } from '@/store/practice';
import { cn } from '@/lib/utils';

const ICONS: Record<SessionMode, typeof BookOpen> = {
  practice: BookOpen,
  exam: FileCheck2,
  timed: Timer,
  weak: Gauge,
  mistake: TriangleAlert,
  bookmarked: Bookmark,
  rapid: Zap,
  custom: SlidersHorizontal,
};

/** Mode picker cards. Modes with nothing to offer show a hint instead of a dead button. */
export default function ModePicker({ onCustom }: { onCustom: () => void }) {
  const startMode = usePractice((s) => s.startMode);
  const emptyReason = usePractice((s) => s.emptyReason);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({ weak: 0, mistake: 0, mistakeDue: 0, nextMistakeDue: null as string | null, bookmarked: 0 });
  const [starting, setStarting] = useState<SessionMode | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [questions, attempts, mistakes, bookmarks] = await Promise.all([
          db.questions.filter((q) => !q.isPYQ).toArray(),
          db.attempts.toArray(),
          db.mistakes.filter((m) => !m.resolved).toArray(),
          db.bookmarks.where('[kind+refId]').between(['question', ''], ['question', '\uffff']).toArray(),
        ]);
        const todayKey = toLocalDateKey(new Date());
        const qById = new Map(questions.map((q) => [q.id, q]));
        const withMeta = attempts
          .map((a) => {
            const q = qById.get(a.questionId);
            return q ? { ...a, topic: q.topic, chapter: q.chapter, subject: q.subject } : null;
          })
          .filter((a): a is NonNullable<typeof a> => a !== null);
        if (!cancelled) {
          setCounts({
            weak: detectWeakTopics(withMeta, new Map()).length,
            mistake: mistakes.length,
            mistakeDue: mistakes.filter((m) => isMistakeDue(m, todayKey)).length,
            nextMistakeDue: nextMistakeDue(mistakes, todayKey),
            bookmarked: bookmarks.length,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function start(mode: SessionMode) {
    if (mode === 'custom') {
      onCustom();
      return;
    }
    setStarting(mode);
    try {
      await startMode(mode);
    } finally {
      setStarting(null);
    }
  }

  const hintFor = (mode: SessionMode): string | null => {
    if (mode === 'weak' && counts.weak === 0) return 'Needs 10+ attempts in a chapter first';
    if (mode === 'mistake' && counts.mistake === 0) return 'No unresolved mistakes yet';
    if (mode === 'mistake' && counts.mistakeDue === 0) {
      return counts.nextMistakeDue ? `None due today — next review ${counts.nextMistakeDue}` : 'None due today';
    }
    if (mode === 'bookmarked' && counts.bookmarked === 0) return 'Bookmark questions to fill this';
    return null;
  };

  const modes = Object.values(MODE_META);

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Practice</h1>
      <p className="mt-1 text-sm text-muted-foreground">Pick a mode. Every attempt is recorded with your answer, time and mode.</p>

      {emptyReason && (
        <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-50 p-3 text-sm dark:bg-amber-950/30" role="alert">
          {emptyReason}
        </p>
      )}

      {loading ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modes.map((m) => {
            const Icon = ICONS[m.mode];
            const hint = hintFor(m.mode);
            return (
              <Card key={m.mode} className={cn(hint && 'border-dashed')}>
                <CardContent className="flex h-full flex-col p-4">
                  <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                  <p className="mt-2 font-semibold">{m.label}</p>
                  <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{m.description}</p>
                  {m.mode === 'mistake' && counts.mistakeDue > 0 && (
                    <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                      {counts.mistakeDue} due today
                    </p>
                  )}
                  {hint ? (
                    <p className="mt-3 text-xs text-muted-foreground" aria-label={`${m.label} unavailable: ${hint}`}>
                      {hint}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void start(m.mode)}
                      disabled={starting !== null}
                      className="mt-3 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {starting === m.mode ? 'Starting…' : m.mode === 'custom' ? 'Configure' : 'Start'}
                    </button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        Shortcuts during a session: <kbd className="rounded border px-1">1</kbd>–<kbd className="rounded border px-1">4</kbd> or{' '}
        <kbd className="rounded border px-1">A</kbd>–<kbd className="rounded border px-1">D</kbd> answer,{' '}
        <kbd className="rounded border px-1">Enter</kbd> submit / next, <kbd className="rounded border px-1">S</kbd> bookmark.
      </p>
    </div>
  );
}
