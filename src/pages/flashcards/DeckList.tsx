import { useEffect, useState } from 'react';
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
import { Layers, Play, Plus, Search, Upload } from 'lucide-react';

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
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    void load();
  }, [load]);

  const todayKey = toLocalDateKey(new Date());
  const visible = cards.filter((c) => !isHidden(c, todayKey));
  const totalDue = visible.filter((c) => c.status !== 'new' && c.dueDate <= todayKey).length;
  const totalNew = visible.filter((c) => c.status === 'new').length;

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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => {
            const counts = deckCounts(cards.filter((c) => c.deckId === deck.id), todayKey);
            return (
              <Link
                key={deck.id}
                to={deck.id}
                className={cn(
                  'block min-w-0 rounded-xl border bg-card shadow-sm transition hover:shadow',
                  'focus-visible:outline-2 focus-visible:outline-ring',
                )}
                aria-label={`${deck.name}: ${counts.due} due, ${counts.new} new, ${counts.total} total`}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="truncate text-base">{deck.name}</CardTitle>
                  {deck.description && (
                    <CardDescription className="line-clamp-1">{deck.description}</CardDescription>
                  )}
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
          })}
        </div>
      )}

      <AnkiImportDialog open={importOpen} onOpenChange={setImportOpen} />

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
