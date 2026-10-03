import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useFlashcards } from '@/store/flashcards';
import SaveButton from '@/components/library/SaveButton';
import type { StudyQueue } from '@/lib/srs';
import { cn } from '@/lib/utils';
import { ArrowLeft, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import type { Flashcard } from '@/types/content';

/**
 * Deck detail (spec Section 13): today's queue summary, card browser with
 * full CRUD, deck rename/delete.
 */
export default function DeckDetail() {
  const { deckId = '' } = useParams();
  const navigate = useNavigate();
  const load = useFlashcards((s) => s.load);
  const loaded = useFlashcards((s) => s.loaded);
  const decks = useFlashcards((s) => s.decks);
  const cards = useFlashcards((s) => s.cards);
  const createCard = useFlashcards((s) => s.createCard);
  const updateCard = useFlashcards((s) => s.updateCard);
  const deleteCard = useFlashcards((s) => s.deleteCard);
  const moveCard = useFlashcards((s) => s.moveCard);
  const updateDeck = useFlashcards((s) => s.updateDeck);
  const deleteDeck = useFlashcards((s) => s.deleteDeck);

  const [cardDialog, setCardDialog] = useState<{ open: boolean; editing: Flashcard | null }>({ open: false, editing: null });
  const [deckDialog, setDeckDialog] = useState(false);
  const [confirmDeleteDeck, setConfirmDeleteDeck] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const deck = decks.find((d) => d.id === deckId);
  const deckCards = useMemo(() => cards.filter((c) => c.deckId === deckId), [cards, deckId]);
  const queueFor = useFlashcards((s) => s.queueFor);
  const [queue, setQueue] = useState<StudyQueue>({ reviews: [], newCards: [], queue: [] });
  // Today's queue honours the daily limits (what was already done today is subtracted).
  useEffect(() => {
    let cancelled = false;
    void queueFor(deckId).then((q) => { if (!cancelled) setQueue(q); });
    return () => { cancelled = true; };
  }, [queueFor, deckId, cards]);

  useEffect(() => {
    if (loaded && !deck) navigate('/flashcards');
  }, [loaded, deck, navigate]);

  if (!loaded || !deck) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6" aria-hidden>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="mt-4 h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/flashcards')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All decks
      </Button>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{deck.name}</h1>
          {deck.description && <p className="mt-1 text-sm text-muted-foreground">{deck.description}</p>}
          <p className="mt-2 text-sm text-muted-foreground tabular-nums">
            {queue.reviews.length} due · {queue.newCards.length} new · {deckCards.length} total
            {deck.isDefault && <span className="ml-2 text-xs">(seeded chapter deck)</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => navigate(`/flashcards/${deckId}/study`)} disabled={queue.queue.length === 0}>
            <Play className="mr-2 h-4 w-4" aria-hidden /> Study now
          </Button>
          <Button variant="outline" onClick={() => setCardDialog({ open: true, editing: null })}>
            <Plus className="mr-2 h-4 w-4" aria-hidden /> Add card
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeckDialog(true)} aria-label="Rename deck">
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          {!deck.isDefault && (
            confirmDeleteDeck ? (
              <>
                <Button variant="destructive" size="sm" onClick={() => { void deleteDeck(deck.id).then(() => navigate('/flashcards')); }}>
                  Confirm delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteDeck(false)}>Keep</Button>
              </>
            ) : (
              <Button variant="ghost" size="icon" onClick={() => setConfirmDeleteDeck(true)} aria-label="Delete deck">
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            )
          )}
        </div>
      </div>

      {deckCards.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              This deck is empty. Add cards manually, or create them from any practice question or mistake.
            </p>
            <Button className="mt-4" onClick={() => setCardDialog({ open: true, editing: null })}>
              <Plus className="mr-2 h-4 w-4" aria-hidden /> Add your first card
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {deckCards.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium">{c.front}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.back}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <StatusBadge status={c.status} />
                    <Badge variant="outline" className="text-xs">interval {c.intervalDays}d</Badge>
                    <Badge variant="outline" className="text-xs">due {c.dueDate}</Badge>
                    {c.suspended && <Badge variant="outline" className="text-xs">suspended</Badge>}
                    {c.leech && <Badge variant="outline" className="text-xs">leech</Badge>}
                    {c.marked && <Badge variant="outline" className="text-xs">marked</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <SaveButton kind="flashcard" refId={c.id} label="flashcard" className="px-2" />
                  <Button variant="ghost" size="icon" onClick={() => setCardDialog({ open: true, editing: c })} aria-label="Edit card">
                    <Pencil className="h-4 w-4" aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c.id)} aria-label="Delete card">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CardDialog
        open={cardDialog.open}
        editing={cardDialog.editing}
        decks={decks}
        currentDeckId={deckId}
        onClose={() => setCardDialog({ open: false, editing: null })}
        onSave={async (front, back, targetDeckId) => {
          if (cardDialog.editing) {
            await updateCard(cardDialog.editing.id, { front, back });
            if (targetDeckId !== deckId) await moveCard(cardDialog.editing.id, targetDeckId);
          } else {
            await createCard({ deckId: targetDeckId, front, back });
          }
          setCardDialog({ open: false, editing: null });
        }}
      />

      <DeckRenameDialog
        open={deckDialog}
        name={deck.name}
        description={deck.description}
        onClose={() => setDeckDialog(false)}
        onSave={async (name, description) => {
          await updateDeck(deck.id, { name, description });
          setDeckDialog(false);
        }}
      />

      <Dialog open={deleteTarget !== null} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete this card?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This removes the card and its review history. This can't be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (deleteTarget) void deleteCard(deleteTarget).then(() => setDeleteTarget(null)); }}>
              Delete card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusBadge({ status }: { status: Flashcard['status'] }) {
  const styles: Record<Flashcard['status'], string> = {
    new: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    learning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    review: 'bg-green-500/15 text-green-700 dark:text-green-300',
    mastered: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
  };
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium capitalize', styles[status])}>
      {status}
    </span>
  );
}

function CardDialog({ open, editing, decks, currentDeckId, onClose, onSave }: {
  open: boolean;
  editing: Flashcard | null;
  decks: { id: string; name: string }[];
  currentDeckId: string;
  onClose: () => void;
  onSave: (front: string, back: string, deckId: string) => Promise<void>;
}) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [targetDeck, setTargetDeck] = useState(currentDeckId);

  useEffect(() => {
    if (open) {
      setFront(editing?.front ?? '');
      setBack(editing?.back ?? '');
      setTargetDeck(editing?.deckId ?? currentDeckId);
    }
  }, [open, editing, currentDeckId]);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? 'Edit card' : 'New card'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="card-front">Front</Label>
            <Textarea id="card-front" value={front} onChange={(e) => setFront(e.target.value)} rows={3} placeholder="Question or prompt" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-back">Back</Label>
            <Textarea id="card-back" value={back} onChange={(e) => setBack(e.target.value)} rows={4} placeholder="Answer" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-deck">Deck</Label>
            <Select value={targetDeck} onValueChange={(v) => setTargetDeck(v ?? currentDeckId)}>
              <SelectTrigger id="card-deck"><SelectValue /></SelectTrigger>
              <SelectContent>
                {decks.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void onSave(front, back, targetDeck)} disabled={!front.trim() || !back.trim()}>
            {editing ? 'Save changes' : 'Add card'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeckRenameDialog({ open, name, description, onClose, onSave }: {
  open: boolean; name: string; description: string; onClose: () => void;
  onSave: (name: string, description: string) => Promise<void>;
}) {
  const [n, setN] = useState(name);
  const [d, setD] = useState(description);
  useEffect(() => {
    if (open) { setN(name); setD(description); }
  }, [open, name, description]);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Rename deck</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rename-name">Name</Label>
            <Input id="rename-name" value={n} onChange={(e) => setN(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rename-desc">Description</Label>
            <Textarea id="rename-desc" value={d} onChange={(e) => setD(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void onSave(n, d)} disabled={!n.trim()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
