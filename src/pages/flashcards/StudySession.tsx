import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useFlashcards, type UndoToken } from '@/store/flashcards';
import { useSettings } from '@/store/settings';
import { cn } from '@/lib/utils';
import {
  ArrowLeft, CheckCircle2, EyeOff, Flag, Pause, Pencil, RotateCcw, Star, Undo2,
} from 'lucide-react';
import type { Flashcard } from '@/types/content';
import { isHidden, type SrsRating } from '@/lib/srs';
import { toLocalDateKey } from '@/lib/time';
import { cardKind, nextCard, previewIntervals, type AnkiOptions } from '@/lib/ankiSched';

const RATINGS: { id: SrsRating; key: string; label: string; hint: string; className: string }[] = [
  { id: 'again', key: '1', label: 'Again', hint: 'Forgot', className: 'border-red-500/50 hover:bg-red-500/10' },
  { id: 'hard', key: '2', label: 'Hard', hint: 'Recalled with effort', className: 'border-amber-500/50 hover:bg-amber-500/10' },
  { id: 'good', key: '3', label: 'Good', hint: 'Recalled', className: 'border-green-500/50 hover:bg-green-500/10' },
  { id: 'easy', key: '4', label: 'Easy', hint: 'Too easy', className: 'border-blue-500/50 hover:bg-blue-500/10' },
];

const FLAG_COLOURS: Record<number, string> = {
  1: 'text-red-500', 2: 'text-orange-500', 3: 'text-green-600', 4: 'text-blue-500',
};

interface HistoryEntry {
  token: UndoToken;
  pendingBefore: string[];
  rating: SrsRating;
}

/**
 * Flashcard study session (spec Section 13): front → space/click to flip →
 * rate 1–4 (Space = Good once flipped). Anki-style scheduling: cards you miss
 * come back within minutes, each button shows when the card returns, and the
 * usual Anki shortcuts work: Z undo, E edit, * mark, @ suspend, ! bury,
 * - bury note, Ctrl+1–4 flag.
 */
export default function StudySession() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const load = useFlashcards((s) => s.load);
  const loaded = useFlashcards((s) => s.loaded);
  const queueFor = useFlashcards((s) => s.queueFor);
  const ankiOptions = useFlashcards((s) => s.ankiOptions);
  const review = useFlashcards((s) => s.review);
  const undo = useFlashcards((s) => s.undo);
  const setSuspended = useFlashcards((s) => s.setSuspended);
  const bury = useFlashcards((s) => s.bury);
  const setFlag = useFlashcards((s) => s.setFlag);
  const setMarked = useFlashcards((s) => s.setMarked);
  const updateCard = useFlashcards((s) => s.updateCard);
  const decks = useFlashcards((s) => s.decks);
  const cards = useFlashcards((s) => s.cards);
  const settings = useSettings((s) => s.settings);

  const [pending, setPending] = useState<string[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [options, setOptions] = useState<AnkiOptions | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [againCount, setAgainCount] = useState(0);
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [editing, setEditing] = useState<{ front: string; back: string } | null>(null);
  const shownAt = useRef(Date.now());

  const deck = deckId ? decks.find((d) => d.id === deckId) : undefined;
  const title = deck ? deck.name : 'All decks';
  const card: Flashcard | null = useMemo(
    () => (currentId ? cards.find((c) => c.id === currentId) ?? null : null),
    [cards, currentId],
  );

  const showCard = useCallback((c: Flashcard | null) => {
    setCurrentId(c?.id ?? null);
    setFlipped(false);
    shownAt.current = Date.now();
  }, []);

  const scopedCards = useCallback(
    () => useFlashcards.getState().cards.filter((c) => !deckId || c.deckId === deckId),
    [deckId],
  );

  const start = useCallback(async () => {
    await load();
    const [q, opts] = await Promise.all([queueFor(deckId), ankiOptions()]);
    const ids = [...q.reviews, ...q.newCards].map((c) => c.id);
    setOptions(opts);
    setPending(ids);
    showCard(nextCard(scopedCards(), ids, new Date(), opts)?.card ?? null);
    setReviewed(0);
    setAgainCount(0);
    setHistory([]);
    setDone(false);
    setReady(true);
  }, [load, queueFor, ankiOptions, deckId, scopedCards, showCard]);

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
      if (!c || isHidden(c, toLocalDateKey(new Date()))) continue;
      if (c.status === 'new') n += 1;
      else r += 1;
    }
    const l = scoped.filter((c) => {
      const k = cardKind(c);
      return (
        (k === 'learning' || k === 'relearning') &&
        !isHidden(c, toLocalDateKey(new Date())) &&
        (c.dueAt ?? 0) <= Date.now() + (options?.learnAheadMinutes ?? 20) * 60_000
      );
    }).length;
    return { new: n, learning: l, review: r };
  }, [cards, pending, deckId, options]);

  const remaining = counts.new + counts.learning + counts.review;
  const progress = reviewed + remaining > 0 ? Math.round((reviewed / (reviewed + remaining)) * 100) : 0;
  const previews = useMemo(
    () => (card && flipped ? previewIntervals(card, new Date(), options) : null),
    [card, flipped, options],
  );

  /** Move on after the current card left the queue (answered, suspended or buried). */
  const advance = useCallback((nextPending: string[]) => {
    const next = nextCard(scopedCards(), nextPending, new Date(), options)?.card ?? null;
    setPending(nextPending);
    showCard(next);
    if (!next) setDone(true);
  }, [scopedCards, options, showCard]);

  const rate = useCallback(async (rating: SrsRating) => {
    if (!card || !flipped || done) return;
    const token = await review(card.id, rating, Date.now() - shownAt.current);
    if (!token) return;
    if (rating === 'again') setAgainCount((n) => n + 1);
    setHistory((h) => [...h, { token, pendingBefore: pending, rating }]);
    setReviewed((n) => n + 1);
    advance(pending.filter((id) => id !== card.id));
  }, [card, flipped, done, review, pending, advance]);

  const undoLast = useCallback(async () => {
    const last = history[history.length - 1];
    if (!last) return;
    const restored = await undo(last.token);
    setHistory((h) => h.slice(0, -1));
    setReviewed((n) => Math.max(0, n - 1));
    if (last.rating === 'again') setAgainCount((n) => Math.max(0, n - 1));
    setPending(last.pendingBefore);
    setDone(false);
    showCard(restored);
  }, [history, undo, showCard]);

  const leaveQueue = useCallback(async (action: () => Promise<void>) => {
    if (!card) return;
    await action();
    advance(pending.filter((id) => id !== card.id));
  }, [card, pending, advance]);

  const suspendCard = useCallback(() => leaveQueue(() => setSuspended([card!.id], true)), [leaveQueue, setSuspended, card]);
  const buryCard = useCallback((note: boolean) => leaveQueue(() => bury([card!.id], note)), [leaveQueue, bury, card]);
  const cycleFlag = useCallback(async (to?: 1 | 2 | 3 | 4) => {
    if (!card) return;
    const next = to !== undefined ? (card.flag === to ? 0 : to) : (((card.flag ?? 0) + 1) % 5) as 0 | 1 | 2 | 3 | 4;
    await setFlag([card.id], next);
  }, [card, setFlag]);
  const toggleMark = useCallback(async () => {
    if (card) await setMarked([card.id], !card.marked);
  }, [card, setMarked]);

  // Keyboard: Space flips (then answers Good), 1–4 rate, plus Anki's editing shortcuts.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (editing) return;
      if ((e.ctrlKey || e.metaKey) && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        void cycleFlag(Number(e.key) as 1 | 2 | 3 | 4);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        void undoLast();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        if (target.tagName === 'BUTTON') return; // let a focused button do its own thing
        e.preventDefault();
        if (!flipped && !done) setFlipped(true);
        else if (flipped && !done) void rate('good');
      } else if (e.key === 'z') void undoLast();
      else if (!card || done) return;
      else if (e.key === 'e') { e.preventDefault(); setEditing({ front: card.front, back: card.back }); }
      else if (e.key === '*') void toggleMark();
      else if (e.key === '@') void suspendCard();
      else if (e.key === '!') void buryCard(false);
      else if (e.key === '-') void buryCard(true);
      else if (flipped) {
        const r = RATINGS.find((x) => x.key === e.key);
        if (r) void rate(r.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [flipped, done, card, editing, rate, undoLast, toggleMark, suspendCard, buryCard, cycleFlag]);

  const backTo = deckId ? `/flashcards/${deckId}` : '/flashcards';
  const unseenNew = scopedCards().filter((c) => c.status === 'new' && !isHidden(c, toLocalDateKey(new Date()))).length;

  async function saveEdit() {
    if (!card || !editing) return;
    await updateCard(card.id, editing);
    setEditing(null);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(backTo)}>
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> {title}
        </Button>
        {ready && history.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => void undoLast()} title="Undo the last answer (Z)">
            <Undo2 className="mr-2 h-4 w-4" aria-hidden /> Undo
          </Button>
        )}
      </div>

      {!ready || !loaded ? (
        <Skeleton className="h-80 w-full" aria-hidden />
      ) : done ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" aria-hidden />
            <h1 className="text-xl font-bold">{reviewed > 0 ? 'Session complete' : 'All caught up'}</h1>
            <p className="text-sm text-muted-foreground">
              {reviewed} review{reviewed === 1 ? '' : 's'} done
              {againCount > 0 && ` · ${againCount} marked Again — they'll come back sooner`}
            </p>
            {unseenNew > 0 && (
              <p className="text-sm text-muted-foreground">
                {unseenNew} new card{unseenNew === 1 ? '' : 's'} waiting — today’s limit
                {settings ? ` of ${settings.flashcardsNewPerDay}` : ''} is reached. Change it in Settings if you want more.
              </p>
            )}
            <div className="mt-2 flex gap-2">
              <Button variant="outline" onClick={() => void start()}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden /> Check again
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
              {unseenNew > 0 && ` ${unseenNew} new card${unseenNew === 1 ? ' is' : 's are'} waiting for tomorrow’s limit.`}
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
            className={cn('relative min-h-[320px] cursor-pointer select-none', !flipped && 'hover:border-muted-foreground/40')}
            onClick={() => { if (!flipped) setFlipped(true); }}
            role="button"
            tabIndex={0}
            aria-label={flipped ? 'Flashcard back shown' : 'Show answer (Space)'}
            onKeyDown={(e) => { if ((e.key === 'Enter') && !flipped) setFlipped(true); }}
          >
            <div className="absolute right-3 top-3 flex gap-1.5" aria-hidden>
              {card.marked && <Star className="h-4 w-4 fill-amber-400 text-amber-500" />}
              {card.flag && <Flag className={cn('h-4 w-4 fill-current', FLAG_COLOURS[card.flag])} />}
            </div>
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

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1" role="toolbar" aria-label="Card actions">
            <Button variant="ghost" size="sm" onClick={() => setEditing({ front: card.front, back: card.back })} title="Edit this card (E)">
              <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void toggleMark()} aria-pressed={!!card.marked} title="Mark (*)">
              <Star className={cn('mr-1.5 h-3.5 w-3.5', card.marked && 'fill-amber-400 text-amber-500')} aria-hidden /> Mark
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void cycleFlag()} title="Flag (Ctrl+1–4)">
              <Flag className={cn('mr-1.5 h-3.5 w-3.5', card.flag && ['fill-current', FLAG_COLOURS[card.flag]])} aria-hidden /> Flag
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void suspendCard()} title="Suspend this card (@)">
              <Pause className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Suspend
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void buryCard(false)} title="Bury until tomorrow (!)">
              <EyeOff className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Bury
            </Button>
          </div>
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit card</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-front">Front</Label>
                <Textarea id="edit-front" rows={3} value={editing.front} onChange={(e) => setEditing({ ...editing, front: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-back">Back</Label>
                <Textarea id="edit-back" rows={4} value={editing.back} onChange={(e) => setEditing({ ...editing, back: e.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => void saveEdit()} disabled={!editing?.front.trim() || !editing?.back.trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
