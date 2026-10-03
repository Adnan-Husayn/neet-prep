import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useFlashcards } from '@/store/flashcards';
import { deckCounts, isHidden } from '@/lib/srs';
import { toLocalDateKey } from '@/lib/time';
import { cn } from '@/lib/utils';
import { AnkiImportDialog } from '@/components/flashcards/AnkiImportDialog';
import { BarChart3, ChevronDown, ChevronRight, Layers, Play, Plus, Search, Sliders, Upload } from 'lucide-react';
import { CustomStudyDialog } from '@/components/flashcards/CustomStudyDialog';
import { buildDeckTree, nodeDecks, type DeckNode } from '@/lib/studyScope';
import type { Deck, Flashcard } from '@/types/content';

/**
 * Deck list (spec Section 13): per-deck new/due counts, study buttons,
 * deck creation. Seeded chapter decks are marked as defaults.
 */
export default function DeckList() {
  const navigate = useNavigate();
  const load = useFlashcards((s) => s.load);
  const loaded = useFlashcards((s) => s.loaded);
  const decks = useFlashcards((s) => s.decks);
  const cards = useFlashcards((s) => s.cards);
  const createDeck = useFlashcards((s) => s.createDeck);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    void load();
  }, [load]);

  const todayKey = toLocalDateKey(new Date());
  const visible = cards.filter((c) => !isHidden(c, todayKey));
  const totalDue = visible.filter((c) => c.status !== 'new' && c.dueDate <= todayKey).length;
  const totalNew = visible.filter((c) => c.status === 'new').length;

  const chapterDecks = decks.filter((d) => d.isDefault);
  const myDecks = decks.filter((d) => !d.isDefault);
  const myTree = useMemo(() => buildDeckTree(myDecks), [myDecks]);
  function toggle(key: string) {
    setCollapsed((c) => {
      const next = new Set(c);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function submit() {
    if (!name.trim()) return;
    const id = await createDeck({ name, description });
    setName('');
    setDescription('');
    setDialogOpen(false);
    navigate(id);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Flashcards</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Anki-style spaced repetition. {totalDue} due · {totalNew} new waiting.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate('browse')}>
            <Search className="mr-2 h-4 w-4" aria-hidden /> Browse
          </Button>
          <Button variant="outline" onClick={() => navigate('stats')}>
            <BarChart3 className="mr-2 h-4 w-4" aria-hidden /> Stats
          </Button>
          <Button variant="outline" onClick={() => setCustomOpen(true)}>
            <Sliders className="mr-2 h-4 w-4" aria-hidden /> Custom study
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="mr-2 h-4 w-4" aria-hidden /> Import from Anki
          </Button>
          <Button variant="outline" onClick={() => navigate('study')}>
            <Play className="mr-2 h-4 w-4" aria-hidden /> Study all due
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" aria-hidden /> New deck
          </Button>
        </div>
      </div>

      {!loaded ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : decks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Layers className="h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="max-w-sm text-sm text-muted-foreground">
              No decks yet. Create one, or add cards from any practice question or mistake.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden /> Create your first deck
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {SUBJECT_GROUPS.map(({ subject, label }) => {
            const group = chapterDecks.filter((d) => d.subject === subject);
            if (group.length === 0) return null;
            const groupCards = cards.filter((c) => group.some((d) => d.id === c.deckId));
            const counts = deckCounts(groupCards, todayKey);
            const key = `subject:${subject}`;
            const open = !collapsed.has(key);
            return (
              <section key={subject} aria-label={label}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggle(key)}
                    aria-expanded={open}
                    className="flex items-center gap-1.5 text-lg font-semibold tracking-tight"
                  >
                    {open ? <ChevronDown className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}
                    {label}
                    <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">
                      {group.length} decks · {counts.due} due · {counts.new} new
                    </span>
                  </button>
                  <Button variant="outline" size="sm" onClick={() => navigate(`study?group=${encodeURIComponent(key)}`)} aria-label={`Study ${label}`}>
                    <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Study {label}
                  </Button>
                </div>
                {open && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {group.map((deck) => <DeckCard key={deck.id} deck={deck} cards={cards} todayKey={todayKey} />)}
                  </div>
                )}
              </section>
            );
          })}

          {myDecks.length > 0 && (
            <section aria-label="My decks">
              <h2 className="mb-3 text-lg font-semibold tracking-tight">My decks and imports</h2>
              <ul className="divide-y rounded-xl border bg-card">
                {myTree.map((node) => (
                  <TreeRow key={node.path} node={node} depth={0} cards={cards} todayKey={todayKey} collapsed={collapsed} toggle={toggle} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <AnkiImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <CustomStudyDialog open={customOpen} onClose={() => setCustomOpen(false)} base={{}} />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New deck</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deck-name">Name</Label>
              <Input
                id="deck-name" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Organic Chemistry — Named Reactions"
                onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deck-desc">Description (optional)</Label>
              <Textarea id="deck-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => void submit()} disabled={!name.trim()}>Create deck</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const SUBJECT_GROUPS: { subject: Deck['subject']; label: string }[] = [
  { subject: 'physics', label: 'Physics' },
  { subject: 'chemistry', label: 'Chemistry' },
  { subject: 'botany', label: 'Botany' },
  { subject: 'zoology', label: 'Zoology' },
];

function DeckCard({ deck, cards, todayKey }: { deck: Deck; cards: Flashcard[]; todayKey: string }) {
  const counts = deckCounts(cards.filter((c) => c.deckId === deck.id), todayKey);
  return (
    <Link
      to={deck.id}
      className={cn(
        'block min-w-0 rounded-xl border bg-card shadow-sm transition hover:shadow',
        'focus-visible:outline-2 focus-visible:outline-ring',
      )}
      aria-label={`${deck.name}: ${counts.due} due, ${counts.new} new, ${counts.total} total`}
    >
      <CardHeader className="pb-2">
        <CardTitle className="truncate text-base">{deck.name}</CardTitle>
        {deck.description && <CardDescription className="line-clamp-1">{deck.description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="flex gap-4 text-sm tabular-nums">
          <span className={cn('font-semibold', counts.due > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
            {counts.due} due
          </span>
          <span className="text-blue-600 dark:text-blue-400">{counts.new} new</span>
          <span className="text-muted-foreground">{counts.total} total</span>
        </div>
      </CardContent>
    </Link>
  );
}

/** One row of the "My decks" tree: a deck, a "Parent::Child" folder, or both. */
function TreeRow({ node, depth, cards, todayKey, collapsed, toggle }: {
  node: DeckNode; depth: number; cards: Flashcard[]; todayKey: string; collapsed: Set<string>; toggle: (k: string) => void;
}) {
  const navigate = useNavigate();
  const ids = new Set(nodeDecks(node).map((d) => d.id));
  const counts = deckCounts(cards.filter((c) => ids.has(c.deckId)), todayKey);
  const hasChildren = node.children.length > 0;
  const key = `deck:${node.path}`;
  const open = !collapsed.has(key);
  return (
    <li>
      <div className="flex items-center gap-2 px-3 py-2" style={{ paddingLeft: `${0.75 + depth * 1.25}rem` }}>
        {hasChildren ? (
          <button type="button" onClick={() => toggle(key)} aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`} className="shrink-0">
            {open ? <ChevronDown className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}
          </button>
        ) : (
          <span className="w-4 shrink-0" aria-hidden />
        )}
        {node.deck ? (
          <Link
            to={node.deck.id}
            className="min-w-0 flex-1 truncate font-medium hover:underline"
            aria-label={`${node.path}: ${counts.due} due, ${counts.new} new, ${counts.total} total`}
          >
            {node.label}
          </Link>
        ) : (
          <span className="min-w-0 flex-1 truncate font-medium">{node.label}</span>
        )}
        <span className="hidden shrink-0 gap-3 text-sm tabular-nums sm:flex">
          <span className={counts.due > 0 ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}>{counts.due} due</span>
          <span className="text-blue-600 dark:text-blue-400">{counts.new} new</span>
          <span className="text-muted-foreground">{counts.total}</span>
        </span>
        <Button
          variant="ghost" size="icon-sm" aria-label={`Study ${node.path}`}
          onClick={() => navigate(`study?group=${encodeURIComponent(key)}`)}
        >
          <Play className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
      {hasChildren && open && (
        <ul className="divide-y border-t">
          {node.children.map((child) => (
            <TreeRow key={child.path} node={child} depth={depth + 1} cards={cards} todayKey={todayKey} collapsed={collapsed} toggle={toggle} />
          ))}
        </ul>
      )}
    </li>
  );
}
