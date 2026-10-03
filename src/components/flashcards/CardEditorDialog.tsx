import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { clozeNumbers } from '@/lib/anki/text';
import { cn } from '@/lib/utils';
import { useFlashcards, type NoteType } from '@/store/flashcards';
import type { Flashcard } from '@/types/content';

const NOTE_TYPES: { id: NoteType; label: string; hint: string }[] = [
  { id: 'basic', label: 'Basic', hint: 'One card: front → back.' },
  { id: 'reversed', label: 'Basic (and reversed)', hint: 'Two cards: front → back and back → front.' },
  { id: 'cloze', label: 'Cloze', hint: 'Hide words with {{c1::answer}}. One card per number.' },
];

interface Props {
  open: boolean;
  /** The card being edited, or null to add a note. */
  editing: Flashcard | null;
  defaultDeckId: string;
  onClose: () => void;
  onSaved?: () => void;
}

/** Add a note (basic, reversed or cloze) or edit one card: text, tags and deck. */
export function CardEditorDialog({ open, editing, defaultDeckId, onClose, onSaved }: Props) {
  const decks = useFlashcards((s) => s.decks);
  const createNote = useFlashcards((s) => s.createNote);
  const updateCard = useFlashcards((s) => s.updateCard);
  const moveCards = useFlashcards((s) => s.moveCards);

  const [type, setType] = useState<NoteType>('basic');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [tags, setTags] = useState('');
  const [deckId, setDeckId] = useState(defaultDeckId);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType('basic');
    setFront(editing?.front ?? '');
    setBack(editing?.back ?? '');
    setTags((editing?.tags ?? []).join(' '));
    setDeckId(editing?.deckId ?? defaultDeckId);
  }, [open, editing, defaultDeckId]);

  const clozes = useMemo(() => clozeNumbers(front), [front]);
  const isCloze = !editing && type === 'cloze';
  const valid = editing
    ? front.trim() !== '' && back.trim() !== ''
    : isCloze
      ? clozes.length > 0
      : front.trim() !== '' && back.trim() !== '';
  const cardCount = isCloze ? clozes.length : type === 'reversed' ? 2 : 1;

  async function save() {
    setBusy(true);
    try {
      const tagList = tags.split(/[\s,]+/).filter(Boolean);
      if (editing) {
        await updateCard(editing.id, { front, back, tags: tagList });
        if (deckId !== editing.deckId) await moveCards([editing.id], deckId);
      } else {
        await createNote({ deckId, type, front, back, tags: tagList });
      }
      onSaved?.();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? 'Edit card' : 'New card'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {!editing && (
            <div className="space-y-1.5">
              <Label id="note-type-label">Card type</Label>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-labelledby="note-type-label">
                {NOTE_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={type === t.id}
                    onClick={() => setType(t.id)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-sm transition',
                      type === t.id ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{NOTE_TYPES.find((t) => t.id === type)?.hint}</p>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="card-front">{isCloze ? 'Text' : 'Front'}</Label>
            <Textarea
              id="card-front" value={front} onChange={(e) => setFront(e.target.value)} rows={3}
              placeholder={isCloze ? 'The {{c1::mitochondrion}} makes {{c2::ATP}}.' : 'Question or prompt'}
            />
            {isCloze && front.trim() !== '' && clozes.length === 0 && (
              <p role="alert" className="text-xs text-destructive">Add at least one cloze deletion, like {'{{c1::answer}}'}.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-back">{isCloze ? 'Extra (optional)' : 'Back'}</Label>
            <Textarea
              id="card-back" value={back} onChange={(e) => setBack(e.target.value)} rows={3}
              placeholder={isCloze ? 'Shown with the answer' : 'Answer'}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-tags">Tags</Label>
            <Input id="card-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="space separated, e.g. mechanics formula" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-deck">Deck</Label>
            <Select value={deckId} onValueChange={(v) => setDeckId(v ?? defaultDeckId)}>
              <SelectTrigger id="card-deck"><SelectValue /></SelectTrigger>
              <SelectContent>
                {decks.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()} disabled={!valid || busy}>
            {editing ? 'Save changes' : cardCount > 1 ? `Add ${cardCount} cards` : 'Add card'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
