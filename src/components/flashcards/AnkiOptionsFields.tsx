import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_ANKI_OPTIONS, type AnkiOptions } from '@/lib/ankiSched';

/** Form state for the Anki scheduler options: steps are typed as text ("1 10"). */
export interface OptionsDraft {
  opts: AnkiOptions;
  learn: string;
  relearn: string;
}

export const stepsToText = (s: number[]) => s.join(' ');

function textToSteps(t: string): number[] | null {
  const parts = t.trim().split(/[\s,]+/).filter(Boolean);
  const nums = parts.map(Number);
  return nums.every((n) => Number.isFinite(n) && n > 0 && n <= 43200) ? nums : null;
}

export function draftFrom(opts: AnkiOptions): OptionsDraft {
  return { opts, learn: stepsToText(opts.learnSteps), relearn: stepsToText(opts.relearnSteps) };
}

export const DEFAULT_DRAFT: OptionsDraft = draftFrom(DEFAULT_ANKI_OPTIONS);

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

/** Validate the draft; returns the options or the first problem found. */
export function readDraft(d: OptionsDraft): { ok: true; options: AnkiOptions } | { ok: false; error: string } {
  const learnSteps = textToSteps(d.learn);
  const relearnSteps = d.relearn.trim() === '' ? [] : textToSteps(d.relearn);
  if (!learnSteps || !relearnSteps) return { ok: false, error: 'Steps are minutes separated by spaces, for example “1 10”.' };
  for (const f of NUMBER_FIELDS) {
    const v = d.opts[f.key];
    if (!Number.isFinite(v) || v < f.min || v > f.max) {
      return { ok: false, error: `${f.label} must be between ${f.min} and ${f.max}.` };
    }
  }
  return { ok: true, options: { ...d.opts, learnSteps, relearnSteps } };
}

/** The Anki scheduler options as form fields; used in Settings and in a deck's own options. */
export function AnkiOptionsFields({ draft, onChange, idPrefix = 'anki' }: {
  draft: OptionsDraft;
  onChange: (d: OptionsDraft) => void;
  idPrefix?: string;
}) {
  const { opts } = draft;
  const setOpts = (o: AnkiOptions) => onChange({ ...draft, opts: o });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-learn`}>Learning steps (minutes)</Label>
        <Input id={`${idPrefix}-learn`} value={draft.learn} onChange={(e) => onChange({ ...draft, learn: e.target.value })} placeholder="1 10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-relearn`}>Relearning steps (minutes)</Label>
        <Input id={`${idPrefix}-relearn`} value={draft.relearn} onChange={(e) => onChange({ ...draft, relearn: e.target.value })} placeholder="10" />
      </div>
      {NUMBER_FIELDS.map((f) => (
        <div key={f.key} className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-${f.key}`}>{f.label}</Label>
          <Input
            id={`${idPrefix}-${f.key}`}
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
        <Label htmlFor={`${idPrefix}-leechAction`}>When a card becomes a leech</Label>
        <select
          id={`${idPrefix}-leechAction`}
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
          id={`${idPrefix}-buryNew`}
          checked={opts.buryNewSiblings}
          onCheckedChange={(c) => setOpts({ ...opts, buryNewSiblings: c === true })}
        />
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-buryNew`}>Bury new siblings</Label>
          <p className="text-xs text-muted-foreground">After you see a card, hide the other new cards from the same note until tomorrow.</p>
        </div>
      </div>
      <div className="flex items-start gap-3 sm:col-span-2">
        <Checkbox
          id={`${idPrefix}-buryReview`}
          checked={opts.buryReviewSiblings}
          onCheckedChange={(c) => setOpts({ ...opts, buryReviewSiblings: c === true })}
        />
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-buryReview`}>Bury review siblings</Label>
          <p className="text-xs text-muted-foreground">Same for the other review cards of the note.</p>
        </div>
      </div>
    </div>
  );
}
