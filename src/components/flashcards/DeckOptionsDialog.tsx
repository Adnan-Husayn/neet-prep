import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { resolveOptions } from '@/lib/ankiSched';
import { useFlashcards } from '@/store/flashcards';
import { useSettings } from '@/store/settings';
import type { Deck } from '@/types/content';
import { AnkiOptionsFields, DEFAULT_DRAFT, draftFrom, readDraft, type OptionsDraft } from './AnkiOptionsFields';

/** A deck's own daily limits and scheduler options; anything not set here follows Settings. */
export function DeckOptionsDialog({ open, deck, onClose }: { open: boolean; deck: Deck; onClose: () => void }) {
  const setDeckOptions = useFlashcards((s) => s.setDeckOptions);
  const settings = useSettings((s) => s.settings);
  const [newPerDay, setNewPerDay] = useState('');
  const [maxReviews, setMaxReviews] = useState('');
  const [draft, setDraft] = useState<OptionsDraft>(DEFAULT_DRAFT);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNewPerDay(deck.options?.newPerDay?.toString() ?? '');
    setMaxReviews(deck.options?.maxReviews?.toString() ?? '');
    setDraft(draftFrom(resolveOptions(deck.options?.anki ?? settings?.ankiOptions)));
    setError(null);
  }, [open, deck, settings?.ankiOptions]);

  async function save() {
    const r = readDraft(draft);
    if (!r.ok) { setError(r.error); return; }
    const limit = (text: string): number | undefined | 'bad' => {
      if (text.trim() === '') return undefined;
      const n = Number(text);
      return Number.isInteger(n) && n >= 0 && n <= 9999 ? n : 'bad';
    };
    const n = limit(newPerDay);
    const m = limit(maxReviews);
    if (n === 'bad' || m === 'bad') { setError('Daily limits are whole numbers from 0 to 9999, or empty to follow Settings.'); return; }
    await setDeckOptions(deck.id, { newPerDay: n, maxReviews: m, anki: r.options });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Options for {deck.name}</DialogTitle>
          <DialogDescription>
            Only this deck uses them. “Use Settings” goes back to the global flashcard options.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="deckopt-new">New cards per day</Label>
            <Input id="deckopt-new" type="number" inputMode="numeric" min={0} max={9999} value={newPerDay}
              onChange={(e) => setNewPerDay(e.target.value)} placeholder={`${settings?.flashcardsNewPerDay ?? 20} (Settings)`} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deckopt-reviews">Maximum reviews per day</Label>
            <Input id="deckopt-reviews" type="number" inputMode="numeric" min={0} max={9999} value={maxReviews}
              onChange={(e) => setMaxReviews(e.target.value)} placeholder={`${settings?.flashcardsMaxReviews ?? 100} (Settings)`} />
          </div>
        </div>
        <AnkiOptionsFields draft={draft} onChange={setDraft} idPrefix="deckopt" />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          {deck.options && (
            <Button variant="outline" onClick={() => { void setDeckOptions(deck.id, null).then(onClose); }}>Use Settings</Button>
          )}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()}>Save options</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
