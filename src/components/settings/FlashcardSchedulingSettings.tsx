import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { DEFAULT_ANKI_OPTIONS, resolveOptions, type AnkiOptions } from '@/lib/ankiSched';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

/** Steps are typed in minutes, space separated: "1 10". */
const stepsToText = (s: number[]) => s.join(' ');
function textToSteps(t: string): number[] | null {
  const parts = t.trim().split(/[\s,]+/).filter(Boolean);
  const nums = parts.map(Number);
  return nums.every((n) => Number.isFinite(n) && n > 0 && n <= 43200) ? nums : null;
}

type NumKey = Exclude<
  keyof AnkiOptions,
  'learnSteps' | 'relearnSteps' | 'buryNewSiblings' | 'buryReviewSiblings' | 'leechAction'
>;
const NUMBER_FIELDS: { key: NumKey; label: string; hint: string; step?: number; min: number; max: number }[] = [
  { key: 'graduatingDays', label: 'Graduating interval (days)', hint: 'Interval after passing the last learning step with Good.', min: 1, max: 365 },
  { key: 'easyDays', label: 'Easy interval (days)', hint: 'Interval when a new card is answered Easy.', min: 1, max: 365 },
  { key: 'startEase', label: 'Starting ease', hint: '2.5 = 250%.', step: 0.05, min: 1.3, max: 5 },
  { key: 'easyBonus', label: 'Easy bonus', hint: 'Extra multiplier when you press Easy on a review.', step: 0.05, min: 1, max: 3 },
  { key: 'hardMultiplier', label: 'Hard interval', hint: 'Multiplier on the interval when you press Hard.', step: 0.05, min: 0.5, max: 2 },
  { key: 'intervalModifier', label: 'Interval modifier', hint: 'Below 1 shows cards more often, above 1 less often.', step: 0.05, min: 0.5, max: 2 },
  { key: 'lapseMultiplier', label: 'New interval after a lapse', hint: 'Fraction of the old interval kept after Again (0 = start over).', step: 0.05, min: 0, max: 1 },
  { key: 'minLapseDays', label: 'Minimum interval after a lapse (days)', hint: '', min: 1, max: 365 },
  { key: 'maxIntervalDays', label: 'Maximum interval (days)', hint: '', min: 1, max: 36500 },
  { key: 'leechThreshold', label: 'Leech threshold (lapses)', hint: 'Cards forgotten this often are flagged. 0 turns it off.', min: 0, max: 100 },
];

/** Anki-style deck options for flashcards. Defaults match Anki's. */
export function FlashcardSchedulingSettings() {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const [opts, setOpts] = useState<AnkiOptions>(DEFAULT_ANKI_OPTIONS);
  const [learn, setLearn] = useState(stepsToText(DEFAULT_ANKI_OPTIONS.learnSteps));
  const [relearn, setRelearn] = useState(stepsToText(DEFAULT_ANKI_OPTIONS.relearnSteps));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const o = resolveOptions(settings?.ankiOptions);
    setOpts(o);
    setLearn(stepsToText(o.learnSteps));
    setRelearn(stepsToText(o.relearnSteps));
  }, [settings?.ankiOptions]);

  async function save() {
    const learnSteps = textToSteps(learn);
    const relearnSteps = relearn.trim() === '' ? [] : textToSteps(relearn);
    if (!learnSteps || !relearnSteps) {
      setError('Steps are minutes separated by spaces, for example “1 10”.');
      return;
    }
    for (const f of NUMBER_FIELDS) {
      const v = opts[f.key];
      if (!Number.isFinite(v) || v < f.min || v > f.max) {
        setError(`${f.label} must be between ${f.min} and ${f.max}.`);
        return;
      }
    }
    setError(null);
    await update({ ankiOptions: { ...opts, learnSteps, relearnSteps } });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function restoreDefaults() {
    setOpts(DEFAULT_ANKI_OPTIONS);
    setLearn(stepsToText(DEFAULT_ANKI_OPTIONS.learnSteps));
    setRelearn(stepsToText(DEFAULT_ANKI_OPTIONS.relearnSteps));
    setError(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Flashcard scheduling</CardTitle>
        <CardDescription>
          Flashcards follow Anki’s scheduler. New cards go through short learning steps, then grow
          by their ease each time you remember them. These are Anki’s default options.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="anki-learn">Learning steps (minutes)</Label>
            <Input id="anki-learn" value={learn} onChange={(e) => setLearn(e.target.value)} placeholder="1 10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="anki-relearn">Relearning steps (minutes)</Label>
            <Input id="anki-relearn" value={relearn} onChange={(e) => setRelearn(e.target.value)} placeholder="10" />
          </div>
          {NUMBER_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`anki-${f.key}`}>{f.label}</Label>
              <Input
                id={`anki-${f.key}`}
                type="number"
                inputMode="decimal"
                step={f.step ?? 1}
                min={f.min}
                max={f.max}
                value={Number.isFinite(opts[f.key]) ? opts[f.key] : ''}
                onChange={(e) => setOpts({ ...opts, [f.key]: e.target.value === '' ? NaN : Number(e.target.value) })}
              />
              {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
            </div>
          ))}
          <div className="space-y-1.5">
            <Label htmlFor="anki-leechAction">When a card becomes a leech</Label>
            <select
              id="anki-leechAction"
              value={opts.leechAction}
              onChange={(e) => setOpts({ ...opts, leechAction: e.target.value as AnkiOptions['leechAction'] })}
              className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option value="tag">Only flag it</option>
              <option value="suspend">Flag and suspend it</option>
            </select>
          </div>
          <div className="flex items-start gap-3 sm:col-span-2">
            <Checkbox
              id="anki-buryNew"
              checked={opts.buryNewSiblings}
              onCheckedChange={(c) => setOpts({ ...opts, buryNewSiblings: c === true })}
            />
            <div className="space-y-1">
              <Label htmlFor="anki-buryNew">Bury new siblings</Label>
              <p className="text-xs text-muted-foreground">After you see a card, hide the other new cards from the same note until tomorrow.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 sm:col-span-2">
            <Checkbox
              id="anki-buryReview"
              checked={opts.buryReviewSiblings}
              onCheckedChange={(c) => setOpts({ ...opts, buryReviewSiblings: c === true })}
            />
            <div className="space-y-1">
              <Label htmlFor="anki-buryReview">Bury review siblings</Label>
              <p className="text-xs text-muted-foreground">Same for the other review cards of the note.</p>
            </div>
          </div>
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        <div className="mt-4 flex items-center gap-3">
          <Button onClick={() => void save()}>
            <Save className="size-4" aria-hidden /> Save scheduling
          </Button>
          <Button variant="outline" onClick={restoreDefaults}>
            <RotateCcw className="size-4" aria-hidden /> Anki defaults
          </Button>
          {saved && <p role="status" className="text-sm font-medium text-[var(--success)]">Saved.</p>}
        </div>
      </CardContent>
    </Card>
  );
}
