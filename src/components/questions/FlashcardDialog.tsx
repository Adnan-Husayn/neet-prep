import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Layers } from 'lucide-react';
import { db } from '@/db/database';
import { usePractice } from '@/store/practice';
import type { Deck } from '@/types/content';

/** Create a flashcard from a question. Front/back default to the question stem and answer. */
export default function FlashcardDialog({ questionId, defaultFront, defaultBack }: { questionId: string; defaultFront: string; defaultBack: string }) {
  const [open, setOpen] = useState(false);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [deckId, setDeckId] = useState('');
  const [front, setFront] = useState(defaultFront);
  const [back, setBack] = useState(defaultBack);
  const [saving, setSaving] = useState(false);
  const createFlashcard = usePractice((s) => s.createFlashcard);

  useEffect(() => {
    if (open) {
      setFront(defaultFront);
      setBack(defaultBack);
      void db.decks.toArray().then((d) => {
        setDecks(d);
        const first = d[0];
        if (first && !deckId) setDeckId(first.id);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function save() {
    if (!deckId || !front.trim() || !back.trim()) return;
    setSaving(true);
    try {
      await createFlashcard(questionId, deckId, front.trim(), back.trim());
      setOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="sm" aria-label="Create a flashcard from this question">
            <Layers className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Flashcard</span>
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New flashcard</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="fc-deck">Deck</Label>
            <Select value={deckId} onValueChange={(v) => setDeckId(v ?? '')}>
              <SelectTrigger id="fc-deck">
                <SelectValue placeholder="Choose a deck" />
              </SelectTrigger>
              <SelectContent>
                {decks.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fc-front">Front</Label>
            <Textarea id="fc-front" value={front} onChange={(e) => setFront(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fc-back">Back</Label>
            <Textarea id="fc-back" value={back} onChange={(e) => setBack(e.target.value)} rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving || !deckId || !front.trim() || !back.trim()}>
              {saving ? 'Saving…' : 'Save card'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
