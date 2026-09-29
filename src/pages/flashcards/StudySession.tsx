import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useFlashcards } from '@/store/flashcards';
import { cn } from '@/lib/utils';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import type { Flashcard } from '@/types/content';
import type { SrsRating } from '@/lib/srs';
import { cardKind, nextCard, previewIntervals, type AnkiOptions } from '@/lib/ankiSched';

const RATINGS: { id: SrsRating; key: string; label: string; hint: string; className: string }[] = [
  { id: 'again', key: '1', label: 'Again', hint: 'Forgot', className: 'border-red-500/50 hover:bg-red-500/10' },
  { id: 'hard', key: '2', label: 'Hard', hint: 'Recalled with effort', className: 'border-amber-500/50 hover:bg-amber-500/10' },
  { id: 'good', key: '3', label: 'Good', hint: 'Recalled', className: 'border-green-500/50 hover:bg-green-500/10' },
  { id: 'easy', key: '4', label: 'Easy', hint: 'Too easy', className: 'border-blue-500/50 hover:bg-blue-500/10' },
];

/**
 * Flashcard study session (spec Section 13): front → space/click to flip →
 * rate 1–4 (Space = Good once flipped). Anki-style scheduling: cards you miss
 * come back within minutes, and each button shows when the card returns.
 */
export default function StudySession() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const load = useFlashcards((s) => s.load);
  const loaded = useFlashcards((s) => s.loaded);
  const queueFor = useFlashcards((s) => s.queueFor);
  const ankiOptions = useFlashcards((s) => s.ankiOptions);
  const review = useFlashcards((s) => s.review);
  const decks = useFlashcards((s) => s.decks);

  const cards = useFlashcards((s) => s.cards);
  const [pending, setPending] = useState<string[]>([]);
  const [card, setCard] = useState<Flashcard | null>(null);
  const [options, setOptions] = useState<AnkiOptions | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [againCount, setAgainCount] = useState(0);
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);

  const deck = deckId ? decks.find((d) => d.id === deckId) : undefined;
  const title = deck ? deck.name : 'All decks';

  const start = useCallback(async () => {
    await load();
    const [q, opts] = await Promise.all([queueFor(deckId), ankiOptions()]);
    const ids = [...q.reviews, ...q.newCards].map((c) => c.id);
    const scoped = useFlashcards.getState().cards.filter((c) => !deckId || c.deckId === deckId);
    setOptions(opts);
    setPending(ids);
    setCard(nextCard(scoped, ids, new Date(), opts)?.card ?? null);
    setFlipped(false);
    setReviewed(0);
    setAgainCount(0);
    setDone(false);
    setReady(true);
  }, [load, queueFor, ankiOptions, deckId]);

  useEffect(() => {
    void start();
  }, [start]);

  // Remaining counts, Anki-style: New · Learning · To review.
  const counts = useMemo(() => {
    const scoped = cards.filter((c) => !deckId || c.deckId === deckId);
    const byId = new Map(scoped.map((c) => [c.id, c]));
    let n = 0;
    let r = 0;
    for (const id of pending) {
      const c = byId.get(id);
      if (!c) continue;
      if (c.status === 'new') n += 1;
      else r += 1;
    }
    const l = scoped.filter((c) => {
      const k = cardKind(c);
      return (k === 'learning' || k === 'relearning') && (c.dueAt ?? 0) <= Date.now() + (options?.learnAheadMinutes ?? 20) * 60_000;
    }).length;
    return { new: n, learning: l, review: r };
  }, [cards, pending, deckId, options]);

  const remaining = counts.new + counts.learning + counts.review;
  const progress = reviewed + remaining > 0 ? Math.round((reviewed / (reviewed + remaining)) * 100) : 0;
  const previews = useMemo(
    () => (card && flipped ? previewIntervals(card, new Date(), options) : null),
    [card, flipped, options],
  );

  const flip = useCallback(() => setFlipped(true), []);

  const rate = useCallback(async (rating: SrsRating) => {
    if (!card || !flipped || done) return;
    if (rating === 'again') setAgainCount((n) => n + 1);
    await review(card.id, rating);
    const nextPending = pending.filter((id) => id !== card.id);
    const scoped = useFlashcards.getState().cards.filter((c) => !deckId || c.deckId === deckId);
    const next = nextCard(scoped, nextPending, new Date(), options)?.card ?? null;
    setPending(nextPending);
    setReviewed((n) => n + 1);
    setFlipped(false);
    setCard(next);
    if (!next) setDone(true);
  }, [card, flipped, done, review, pending, deckId, options]);

  // Keyboard: Space flips (then answers Good), 1–4 rate (only when flipped).
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!flipped && !done) flip();
        else if (flipped && !done) void rate('good');
      } else if (flipped && !done) {
        const r = RATINGS.find((x) => x.key === e.key);
        if (r) void rate(r.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [flipped, done, flip, rate]);

  const restart = start;

  const backTo = deckId ? `/flashcards/${deckId}` : '/flashcards';

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(backTo)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> {title}
      </Button>

      {!ready || !loaded ? (
        <Skeleton className="h-80 w-full" aria-hidden />
      ) : done ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" aria-hidden />
            <h1 className="text-xl font-bold">Session complete</h1>
            <p className="text-sm text-muted-foreground">
              {reviewed} review{reviewed === 1 ? '' : 's'} done
              {againCount > 0 && ` · ${againCount} marked Again — they'll come back sooner`}
            </p>
            <div className="mt-2 flex gap-2">
              <Button variant="outline" onClick={() => void restart()}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden /> Study again
              </Button>
              <Button onClick={() => navigate(backTo)}>Back to decks</Button>
            </div>
          </CardContent>
        </Card>
      ) : !card ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h1 className="text-xl font-bold">All caught up</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Nothing is due right now. New cards appear as you add them, and reviews return on schedule.
            </p>
            <Button className="mt-4" onClick={() => navigate(backTo)}>Back to decks</Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              <span className="text-blue-600 dark:text-blue-400">New {counts.new}</span>
              {' · '}<span className="text-red-600 dark:text-red-400">Learning {counts.learning}</span>
              {' · '}<span className="text-green-600 dark:text-green-400">To review {counts.review}</span>
              {cardKind(card) === 'new' && <span className="ml-2 rounded-full bg-blue-500/15 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">New</span>}
              {card.leech && <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">Leech</span>}
            </p>
            <Progress value={progress} className="w-40" aria-label={`${progress}% complete`} />
          </div>

          <Card
            className={cn('min-h-[320px] cursor-pointer select-none', !flipped && 'hover:border-muted-foreground/40')}
            onClick={() => { if (!flipped) flip(); }}
            role="button"
            tabIndex={0}
            aria-label={flipped ? 'Flashcard back shown' : 'Show answer (Space)'}
            onKeyDown={(e) => { if ((e.key === 'Enter') && !flipped) flip(); }}
          >
            <CardContent className="flex min-h-[320px] flex-col items-center justify-center p-8 text-center">
              {!flipped ? (
                <>
                  <p className="whitespace-pre-wrap text-lg leading-relaxed">{card.front}</p>
                  <p className="mt-6 text-xs text-muted-foreground">Press Space or tap to reveal</p>
                </>
              ) : (
                <div className="w-full">
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{card.front}</p>
                  <div className="my-4 border-t" />
                  <p className="whitespace-pre-wrap text-lg leading-relaxed">{card.back}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {flipped && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Rate your recall">
              {RATINGS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => void rate(r.id)}
                  className={cn(
                    'rounded-xl border-2 bg-card p-3 text-center transition',
                    'focus-visible:outline-2 focus-visible:outline-ring',
                    r.className,
                  )}
                >
                  <span className="block font-semibold">{r.label}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{previews?.[r.id] ?? r.hint}</span>
                  <kbd className="mt-1 inline-block rounded border bg-muted px-1.5 text-[10px] text-muted-foreground" aria-hidden>{r.key}</kbd>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
