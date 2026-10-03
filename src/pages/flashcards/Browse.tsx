import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Flag, HelpCircle, Plus, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { CardEditorDialog } from '@/components/flashcards/CardEditorDialog';
import { compileSearch, SearchSyntaxError, type Matcher } from '@/lib/cardSearch';
import { cardKind } from '@/lib/ankiSched';
import { isHidden } from '@/lib/srs';
import { toLocalDateKey } from '@/lib/time';
import { cn } from '@/lib/utils';
import { useFlashcards } from '@/store/flashcards';
import type { Flashcard } from '@/types/content';

const PAGE = 100;

type SortKey = 'front' | 'deck' | 'due' | 'interval' | 'ease' | 'lapses' | 'reps';

const QUICK: { label: string; query: string }[] = [
  { label: 'Due', query: 'is:due' },
  { label: 'New', query: 'is:new' },
  { label: 'Learning', query: 'is:learn' },
  { label: 'Suspended', query: 'is:suspended' },
  { label: 'Leeches', query: 'is:leech' },
  { label: 'Marked', query: 'is:marked' },
  { label: 'Flagged', query: '-flag:0' },
];

const FLAG_COLOURS: Record<number, string> = { 1: 'text-red-500', 2: 'text-orange-500', 3: 'text-green-600', 4: 'text-blue-500' };

function stateLabel(c: Flashcard, todayKey: string): string {
  if (c.suspended) return 'Suspended';
  if (c.buriedUntil && c.buriedUntil > todayKey) return 'Buried';
  const k = cardKind(c);
  return k === 'new' ? 'New' : k === 'learning' ? 'Learning' : k === 'relearning' ? 'Relearning' : c.status === 'mastered' ? 'Mastered' : 'Review';
}

/**
 * Card browser, like Anki's: search every card with Anki-style queries, sort,
 * select many and suspend, flag, tag, move, reset or delete them together.
 */
export default function Browse() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const load = useFlashcards((s) => s.load);
  const loaded = useFlashcards((s) => s.loaded);
  const cards = useFlashcards((s) => s.cards);
  const decks = useFlashcards((s) => s.decks);
  const setSuspended = useFlashcards((s) => s.setSuspended);
  const setFlag = useFlashcards((s) => s.setFlag);
  const setMarked = useFlashcards((s) => s.setMarked);
  const setTags = useFlashcards((s) => s.setTags);
  const moveCards = useFlashcards((s) => s.moveCards);
  const deleteCards = useFlashcards((s) => s.deleteCards);
  const resetProgress = useFlashcards((s) => s.resetProgress);

  const initial = params.get('q') ?? '';
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState(initial);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'due', dir: 1 });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [shown, setShown] = useState(PAGE);
  const [editing, setEditing] = useState<Flashcard | null>(null);
  const [adding, setAdding] = useState(false);
  const [help, setHelp] = useState(false);
  const [tagDialog, setTagDialog] = useState(false);
  const [tagText, setTagText] = useState('');
  const [moveDialog, setMoveDialog] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const [confirm, setConfirm] = useState<'delete' | 'reset' | null>(null);

  useEffect(() => { void load(); }, [load]);

  // Apply the query shortly after typing stops, and keep it in the address for sharing/back.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(input);
      setShown(PAGE);
      setParams(input ? { q: input } : {}, { replace: true });
    }, 200);
    return () => clearTimeout(t);
  }, [input, setParams]);

  const todayKey = toLocalDateKey(new Date());
  const deckNames = useMemo(() => new Map(decks.map((d) => [d.id, d.name])), [decks]);

  const { matcher, error } = useMemo((): { matcher: Matcher; error: string | null } => {
    try {
      return { matcher: compileSearch(query, { todayKey, deckName: (id) => deckNames.get(id) ?? '' }), error: null };
    } catch (e) {
      return { matcher: () => false, error: e instanceof SearchSyntaxError ? e.message : 'That search could not be read.' };
    }
  }, [query, todayKey, deckNames]);

  const results = useMemo(() => {
    const rows = cards.filter(matcher);
    const value = (c: Flashcard): string | number => {
      switch (sort.key) {
        case 'front': return c.front.toLowerCase();
        case 'deck': return (deckNames.get(c.deckId) ?? '').toLowerCase();
        case 'due': return c.status === 'new' ? `~${String(c.position ?? 0).padStart(9, '0')}` : c.dueDate;
        case 'interval': return c.intervalDays;
        case 'ease': return c.status === 'new' ? 0 : c.easeFactor;
        case 'lapses': return c.lapses ?? 0;
        default: return c.repetitions;
      }
    };
    return rows.sort((a, b) => {
      const x = value(a);
      const y = value(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || a.id.localeCompare(b.id);
    });
  }, [cards, matcher, sort, deckNames]);

  const selectedIds = [...selected].filter((id) => cards.some((c) => c.id === id));
  const allSelected = results.length > 0 && results.every((c) => selected.has(c.id));

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }
  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const selectedCards = cards.filter((c) => selected.has(c.id));
  const allSuspended = selectedCards.length > 0 && selectedCards.every((c) => c.suspended);
  const allMarked = selectedCards.length > 0 && selectedCards.every((c) => c.marked);

  async function applyTags(mode: 'add' | 'remove') {
    const list = tagText.split(/[\s,]+/).filter(Boolean);
    if (list.length === 0) return;
    await setTags(selectedIds, mode === 'add' ? { add: list } : { remove: list });
    setTagDialog(false);
    setTagText('');
  }

  const header = (key: SortKey, label: string, className = '') => (
    <th scope="col" className={cn('px-2 py-2 text-left font-medium', className)} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => toggleSort(key)} className="inline-flex items-center gap-1 hover:text-foreground">
        {label}
        {sort.key === key && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" aria-hidden /> : <ArrowDown className="h-3 w-3" aria-hidden />)}
      </button>
    </th>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/flashcards')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All decks
      </Button>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Browse cards</h1>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {results.length} of {cards.length} cards
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-2 h-4 w-4" aria-hidden /> Add card
        </Button>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <Input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Search: newton  deck:Physics  tag:formula  is:due  prop:ivl>=21'
          aria-label="Search cards"
          aria-invalid={error ? true : undefined}
        />
        <Button variant="ghost" size="icon" onClick={() => setHelp(true)} aria-label="Search help">
          <HelpCircle className="h-4 w-4" aria-hidden />
        </Button>
      </div>
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => setInput(q.query)}
            className={cn('rounded-full border px-3 py-1 text-xs transition hover:bg-muted', input === q.query && 'border-primary bg-primary/10 font-medium')}
          >
            {q.label}
          </button>
        ))}
        {input && (
          <button type="button" onClick={() => setInput('')} className="rounded-full px-3 py-1 text-xs text-muted-foreground hover:underline">
            Clear
          </button>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-1.5 rounded-lg border bg-card p-2 shadow-sm" role="toolbar" aria-label="Actions for selected cards">
          <span className="px-2 text-sm font-medium tabular-nums">{selectedIds.length} selected</span>
          <Button size="sm" variant="outline" onClick={() => void setSuspended(selectedIds, !allSuspended)}>
            {allSuspended ? 'Unsuspend' : 'Suspend'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => void setMarked(selectedIds, !allMarked)}>
            {allMarked ? 'Unmark' : 'Mark'}
          </Button>
          <select
            aria-label="Set flag"
            value=""
            onChange={(e) => { if (e.target.value !== '') void setFlag(selectedIds, Number(e.target.value) as 0 | 1 | 2 | 3 | 4); }}
            className="h-7 rounded-lg border border-input bg-background px-2 text-xs"
          >
            <option value="">Flag…</option>
            <option value="1">Red</option>
            <option value="2">Orange</option>
            <option value="3">Green</option>
            <option value="4">Blue</option>
            <option value="0">No flag</option>
          </select>
          <Button size="sm" variant="outline" onClick={() => setTagDialog(true)}>Tags…</Button>
          <Button size="sm" variant="outline" onClick={() => { setMoveTo(decks[0]?.id ?? ''); setMoveDialog(true); }}>Move…</Button>
          <Button size="sm" variant="outline" onClick={() => setConfirm('reset')}>Forget…</Button>
          <Button size="sm" variant="destructive" onClick={() => setConfirm('delete')}>Delete…</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear selection</Button>
        </div>
      )}

      {!loaded ? (
        <Skeleton className="h-64 w-full" aria-hidden />
      ) : results.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {error ? 'Fix the search to see cards.' : cards.length === 0 ? 'No cards yet. Add one, or import a deck from Anki.' : 'No cards match this search.'}
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="w-10 px-2 py-2">
                  <Checkbox
                    aria-label="Select all matching cards"
                    checked={allSelected}
                    onCheckedChange={(c) => setSelected(c === true ? new Set(results.map((r) => r.id)) : new Set())}
                  />
                </th>
                {header('front', 'Card')}
                {header('deck', 'Deck', 'hidden md:table-cell')}
                <th scope="col" className="px-2 py-2 text-left font-medium">State</th>
                {header('due', 'Due')}
                {header('interval', 'Interval', 'hidden sm:table-cell')}
                {header('ease', 'Ease', 'hidden lg:table-cell')}
                {header('lapses', 'Lapses', 'hidden lg:table-cell')}
                {header('reps', 'Reviews', 'hidden lg:table-cell')}
              </tr>
            </thead>
            <tbody>
              {results.slice(0, shown).map((c) => (
                <tr key={c.id} className={cn('border-b last:border-0 hover:bg-muted/40', selected.has(c.id) && 'bg-primary/5', isHidden(c, todayKey) && 'opacity-60')}>
                  <td className="px-2 py-2">
                    <Checkbox aria-label={`Select card: ${c.front.slice(0, 40)}`} checked={selected.has(c.id)} onCheckedChange={() => toggle(c.id)} />
                  </td>
                  <td className="max-w-[28rem] px-2 py-2">
                    <button type="button" onClick={() => setEditing(c)} className="block w-full min-w-0 text-left" aria-label={`Edit card: ${c.front.slice(0, 40)}`}>
                      <span className="flex items-center gap-1.5">
                        {c.marked && <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" aria-label="Marked" />}
                        {c.flag && <Flag className={cn('h-3.5 w-3.5 shrink-0 fill-current', FLAG_COLOURS[c.flag])} aria-label={`Flag ${c.flag}`} />}
                        <span className="truncate font-medium">{c.front}</span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{c.back}</span>
                      {c.tags && c.tags.length > 0 && (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{c.tags.map((t) => `#${t}`).join(' ')}</span>
                      )}
                    </button>
                  </td>
                  <td className="hidden max-w-[12rem] truncate px-2 py-2 text-muted-foreground md:table-cell">{deckNames.get(c.deckId) ?? '—'}</td>
                  <td className="whitespace-nowrap px-2 py-2">
                    {stateLabel(c, todayKey)}{c.leech ? ' · leech' : ''}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 tabular-nums">{c.status === 'new' ? '—' : c.dueDate}</td>
                  <td className="hidden px-2 py-2 tabular-nums sm:table-cell">{cardKind(c) === 'review' ? `${c.intervalDays}d` : '—'}</td>
                  <td className="hidden px-2 py-2 tabular-nums lg:table-cell">{c.status === 'new' ? '—' : `${Math.round(c.easeFactor * 100)}%`}</td>
                  <td className="hidden px-2 py-2 tabular-nums lg:table-cell">{c.lapses ?? 0}</td>
                  <td className="hidden px-2 py-2 tabular-nums lg:table-cell">{c.repetitions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {results.length > shown && (
        <div className="mt-3 text-center">
          <Button variant="outline" onClick={() => setShown((n) => n + PAGE)}>
            Show more ({results.length - shown} left)
          </Button>
        </div>
      )}

      <CardEditorDialog open={adding} editing={null} defaultDeckId={decks[0]?.id ?? ''} onClose={() => setAdding(false)} />
      <CardEditorDialog open={editing !== null} editing={editing} defaultDeckId={editing?.deckId ?? ''} onClose={() => setEditing(null)} />

      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Search syntax</DialogTitle>
            <DialogDescription>Like Anki’s browser. Words are combined with “and”.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-1 text-sm">
            <li><code>newton</code>, <code>"second law"</code> — text in the front, back or tags</li>
            <li><code>front:x</code>, <code>back:x</code> — one side only; <code>*</code> is a wildcard</li>
            <li><code>-term</code>, <code>a or b</code>, <code>( … )</code> — not, or, grouping</li>
            <li><code>deck:Physics</code> — a deck and its subdecks</li>
            <li><code>tag:formula</code>, <code>tag:none</code></li>
            <li><code>is:new</code> <code>is:due</code> <code>is:learn</code> <code>is:review</code> <code>is:suspended</code> <code>is:buried</code> <code>is:leech</code> <code>is:marked</code> <code>is:mature</code></li>
            <li><code>flag:1</code> … <code>flag:4</code>, <code>flag:0</code> for none</li>
            <li><code>prop:ivl&gt;=21</code>, <code>prop:ease&lt;2</code>, <code>prop:lapses&gt;3</code>, <code>prop:due&lt;0</code></li>
            <li><code>subject:physics</code>, <code>chapter:optics</code></li>
          </ul>
          <DialogFooter><Button onClick={() => setHelp(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={tagDialog} onOpenChange={setTagDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tags for {selectedIds.length} card{selectedIds.length === 1 ? '' : 's'}</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-tags">Tags (space separated)</Label>
            <Input id="bulk-tags" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="formula revise" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => void applyTags('remove')} disabled={!tagText.trim()}>Remove tags</Button>
            <Button onClick={() => void applyTags('add')} disabled={!tagText.trim()}>Add tags</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={moveDialog} onOpenChange={setMoveDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Move {selectedIds.length} card{selectedIds.length === 1 ? '' : 's'} to…</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-move">Deck</Label>
            <select id="bulk-move" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm">
              {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveDialog(false)}>Cancel</Button>
            <Button onClick={() => { void moveCards(selectedIds, moveTo).then(() => setMoveDialog(false)); }} disabled={!moveTo}>Move</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirm !== null} onOpenChange={(o) => { if (!o) setConfirm(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm === 'delete' ? 'Delete' : 'Forget'} {selectedIds.length} card{selectedIds.length === 1 ? '' : 's'}?</DialogTitle>
            <DialogDescription>
              {confirm === 'delete'
                ? 'The cards are removed for good. This can’t be undone.'
                : 'They become new cards again: intervals, ease and lapses are cleared.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button
              variant={confirm === 'delete' ? 'destructive' : 'default'}
              onClick={() => {
                const run = confirm === 'delete' ? deleteCards(selectedIds) : resetProgress(selectedIds);
                void run.then(() => { setConfirm(null); if (confirm === 'delete') setSelected(new Set()); });
              }}
            >
              {confirm === 'delete' ? 'Delete cards' : 'Forget cards'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

