import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { scopeToQuery, type StudyScope } from '@/lib/studyScope';

type Mode = 'extraNew' | 'extraReviews' | 'aheadDays' | 'forgottenDays';

const MODES: { id: Mode; label: string; unit: string; initial: number }[] = [
  { id: 'extraNew', label: 'Increase today’s new card limit by', unit: 'cards', initial: 10 },
  { id: 'extraReviews', label: 'Increase today’s review limit by', unit: 'cards', initial: 20 },
  { id: 'aheadDays', label: 'Study ahead: review cards due in the next', unit: 'days', initial: 3 },
  { id: 'forgottenDays', label: 'Review cards you forgot in the last', unit: 'days', initial: 1 },
];

/** Anki's custom study: bend today's session without changing any settings. */
export function CustomStudyDialog({ open, onClose, base }: { open: boolean; onClose: () => void; base: StudyScope }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('extraNew');
  const [amount, setAmount] = useState('10');

  const n = Number(amount);
  const valid = Number.isInteger(n) && n > 0 && n <= 9999;

  function start() {
    if (!valid) return;
    const scope: StudyScope = { ...base, [mode]: n };
    const path = base.deckId ? `/flashcards/${base.deckId}/study` : '/flashcards/study';
    onClose();
    navigate(`${path}${scopeToQuery(scope)}`);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Custom study</DialogTitle>
          <DialogDescription>Study more, ahead of schedule, or revisit mistakes — your settings stay as they are.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2" role="radiogroup" aria-label="Custom study type">
          {MODES.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input
                type="radio" name="custom-study" checked={mode === m.id}
                onChange={() => { setMode(m.id); setAmount(String(m.initial)); }}
              />
              <span>{m.label}</span>
            </label>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number" inputMode="numeric" min={1} max={9999} value={amount} aria-label="Amount"
            onChange={(e) => setAmount(e.target.value)} className="w-28"
          />
          <span className="text-sm text-muted-foreground">{MODES.find((m) => m.id === mode)?.unit}</span>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={start} disabled={!valid}>Start studying</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
