import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MOCK_SUBJECTS, SUBJECT_LABELS, defaultCustomForm, normaliseMix, suggestMockName, useMocks, type CustomMockForm } from '@/store/mocks';
import { NEET_PATTERN } from '@/lib/examPattern';
import { cn } from '@/lib/utils';
import { AlertTriangle, ArrowLeft, Timer } from 'lucide-react';
import type { Subject } from '@/types/content';
import type { MockSpec } from '@/lib/mockScoring';

type MockKind = 'full' | 'subject' | 'chapter' | 'custom';

const KIND_INFO: Record<MockKind, { title: string; blurb: string }> = {
  full: { title: 'Full NEET Mock', blurb: '180 questions · 45 per subject · 180 min · 720 marks. The real thing.' },
  subject: { title: 'Subject Mock', blurb: 'One subject, up to 45 questions. Drill a whole subject under time.' },
  chapter: { title: 'Chapter Mock', blurb: 'One chapter, up to 15 questions. Test a chapter you just finished.' },
  custom: { title: 'Custom Mock', blurb: 'Your count, subjects, difficulty mix and time. Marking stays +4 / −1 / 0.' },
};

/**
 * Mock setup (spec Section 10): pick a type, configure, start.
 * If the bank is too small, the exact available count is shown and a
 * smaller mock is offered.
 */
export default function MockSetup() {
  const navigate = useNavigate();
  const availability = useMocks((s) => s.availability);
  const createMock = useMocks((s) => s.createMock);
  const [kind, setKind] = useState<MockKind>('full');
  const [avail, setAvail] = useState<Awaited<ReturnType<ReturnType<typeof useMocks.getState>['availability']>> | null>(null);
  const [subject, setSubject] = useState<Subject>('physics');
  const [chapter, setChapter] = useState<string>('');
  const [count, setCount] = useState(45);
  const [durationMin, setDurationMin] = useState(45);
  const [custom, setCustom] = useState<CustomMockForm>(defaultCustomForm);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    void availability().then(setAvail);
  }, [availability]);

  const chaptersForSubject = useMemo(
    () => (avail?.chapters ?? []).filter((c) => c.subject === subject),
    [avail, subject],
  );

  useEffect(() => {
    if (chaptersForSubject.length > 0 && !chaptersForSubject.some((c) => c.chapter === chapter)) {
      setChapter(chaptersForSubject[0]?.chapter ?? '');
    }
  }, [chaptersForSubject, chapter]);

  const chapterCount = chaptersForSubject.find((c) => c.chapter === chapter)?.count ?? 0;

  async function start(spec: MockSpec, duration: number) {
    setError(null);
    setStarting(true);
    try {
      const name = await suggestMockName(spec.kind, 'subject' in spec ? spec.subject : undefined);
      const res = await createMock(spec, { name, durationMin: duration });
      if (res.ok) {
        navigate(`../${res.id}`);
      } else {
        setError(
          `Not enough questions: ${res.available} available, ${res.requested} needed. ` +
            `Import more questions or build a smaller mock below.`,
        );
      }
    } finally {
      setStarting(false);
    }
  }

  function startSmaller() {
    // Build the biggest mock the bank supports with the current type.
    if (kind === 'full' && avail) {
      const per = Math.min(...MOCK_SUBJECTS.map((s) => avail.perSubject[s]));
      if (per <= 0) return;
      const total = per * 4;
      void start(
        { kind: 'custom', subjects: [...MOCK_SUBJECTS], count: total, difficultyMix: { easy: 34, medium: 33, hard: 33 } },
        total,
      );
    } else if (kind === 'custom') {
      void start(
        { kind: 'custom', subjects: custom.subjects, count: Math.min(custom.count, avail?.total ?? 0), difficultyMix: normaliseMix(custom) },
        custom.durationMin,
      );
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('..')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All mocks
      </Button>
      <h1 className="text-2xl font-bold tracking-tight">New mock test</h1>
      <p className="mt-1 text-sm text-muted-foreground">Marking is always +4 correct, −1 incorrect, 0 unattempted.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Mock type">
        {(Object.keys(KIND_INFO) as MockKind[]).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => { setKind(k); setError(null); }}
            className={cn(
              'rounded-xl border bg-card p-4 text-left shadow-sm transition',
              'focus-visible:outline-2 focus-visible:outline-ring',
              kind === k ? 'border-primary ring-1 ring-primary' : 'hover:border-muted-foreground/40',
            )}
          >
            <p className="font-medium">{KIND_INFO[k].title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{KIND_INFO[k].blurb}</p>
          </button>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg">{KIND_INFO[kind].title}</CardTitle>
          <CardDescription>
            {avail ? `${avail.total} questions in your bank` : 'Checking your question bank…'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!avail ? (
            <Skeleton className="h-40 w-full" aria-hidden />
          ) : (
            <>
              {kind === 'full' && <FullConfig avail={avail.perSubject} />}
              {kind === 'subject' && (
                <SubjectConfig
                  subject={subject} setSubject={setSubject}
                  count={count} setCount={setCount}
                  durationMin={durationMin} setDurationMin={setDurationMin}
                  max={avail.perSubject[subject]}
                />
              )}
              {kind === 'chapter' && (
                <ChapterConfig
                  subject={subject} setSubject={setSubject}
                  chapter={chapter} setChapter={setChapter}
                  chapters={chaptersForSubject} chapterCount={chapterCount}
                  durationMin={durationMin} setDurationMin={setDurationMin}
                />
              )}
              {kind === 'custom' && <CustomConfig form={custom} setForm={setCustom} total={avail.total} />}

              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" aria-hidden />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-wrap gap-2">
                <Button disabled={starting} onClick={() => void start(buildSpec(kind, subject, chapter, count, custom), effectiveDuration(kind, durationMin, custom))}>
                  <Timer className="mr-2 h-4 w-4" aria-hidden /> {starting ? 'Building…' : 'Start mock'}
                </Button>
                {error && (kind === 'full' || kind === 'custom') && (
                  <Button variant="secondary" disabled={starting} onClick={startSmaller}>
                    Build with what's available
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function buildSpec(kind: MockKind, subject: Subject, chapter: string, count: number, custom: CustomMockForm): MockSpec {
  if (kind === 'full') return { kind: 'full' };
  if (kind === 'subject') return { kind: 'subject', subject, count };
  if (kind === 'chapter') return { kind: 'chapter', subject, chapter, count };
  return {
    kind: 'custom',
    subjects: custom.subjects.length > 0 ? custom.subjects : [...MOCK_SUBJECTS],
    count: Math.max(1, custom.count),
    difficultyMix: normaliseMix(custom),
  };
}

function effectiveDuration(kind: MockKind, durationMin: number, custom: CustomMockForm): number {
  if (kind === 'full') return NEET_PATTERN.durationMin;
  if (kind === 'custom') return Math.max(1, custom.durationMin);
  return Math.max(1, durationMin);
}

function FullConfig({ avail }: { avail: Record<Subject, number> }) {
  const per = NEET_PATTERN.questionsPerSubject;
  const ok = MOCK_SUBJECTS.every((s) => avail[s] >= per[s]);
  return (
    <div>
      <p className="text-sm font-medium">Official pattern — availability check</p>
      <ul className="mt-2 space-y-1 text-sm">
        {MOCK_SUBJECTS.map((s) => {
          const have = avail[s] >= per[s];
          return (
            <li key={s} className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span>{SUBJECT_LABELS[s]}</span>
              <span className={cn('tabular-nums', have ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400')}>
                {avail[s]} / {per[s]} {have ? 'ready' : 'short'}
              </span>
            </li>
          );
        })}
      </ul>
      {!ok && (
        <p className="mt-2 text-sm text-muted-foreground">
          Your bank is short in some subjects. You can still build a smaller mock with what's available.
        </p>
      )}
      <p className="mt-2 text-sm text-muted-foreground">Duration: {NEET_PATTERN.durationMin} minutes · Max marks: {NEET_PATTERN.maxMarks}</p>
    </div>
  );
}

function NumberField({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id} type="number" min={min} max={max} value={value}
        onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
        className="w-32"
      />
    </div>
  );
}

function SubjectConfig(props: {
  subject: Subject; setSubject: (s: Subject) => void;
  count: number; setCount: (n: number) => void;
  durationMin: number; setDurationMin: (n: number) => void; max: number;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Subject</Label>
        <RadioGroup value={props.subject} onValueChange={(v) => props.setSubject(v as Subject)} className="flex flex-wrap gap-2">
          {MOCK_SUBJECTS.map((s) => (
            <div key={s} className="flex items-center space-x-2 rounded-lg border px-3 py-2">
              <RadioGroupItem value={s} id={`subj-${s}`} />
              <Label htmlFor={`subj-${s}`} className="cursor-pointer">{SUBJECT_LABELS[s]}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <p className="text-sm text-muted-foreground">{props.max} {SUBJECT_LABELS[props.subject]} questions available.</p>
      <div className="flex flex-wrap gap-4">
        <NumberField id="subj-count" label="Questions" value={props.count} min={1} max={Math.max(1, props.max)} onChange={(v) => { props.setCount(v); props.setDurationMin(v); }} />
        <NumberField id="subj-dur" label="Duration (min)" value={props.durationMin} min={1} max={600} onChange={props.setDurationMin} />
      </div>
    </div>
  );
}

function ChapterConfig(props: {
  subject: Subject; setSubject: (s: Subject) => void;
  chapter: string; setChapter: (c: string) => void;
  chapters: { subject: Subject; chapter: string; count: number }[];
  chapterCount: number; durationMin: number; setDurationMin: (n: number) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ch-subject">Subject</Label>
          <Select value={props.subject} onValueChange={(v) => props.setSubject((v ?? 'physics') as Subject)}>
            <SelectTrigger id="ch-subject"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MOCK_SUBJECTS.map((s) => <SelectItem key={s} value={s}>{SUBJECT_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ch-chapter">Chapter</Label>
          <Select value={props.chapter} onValueChange={(v) => props.setChapter(v ?? '')}>
            <SelectTrigger id="ch-chapter"><SelectValue placeholder="Choose a chapter" /></SelectTrigger>
            <SelectContent>
              {props.chapters.map((c) => (
                <SelectItem key={c.chapter} value={c.chapter}>{c.chapter} ({c.count})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        {props.chapterCount} questions available — the mock uses up to 15.
      </p>
      <NumberField id="ch-dur" label="Duration (min)" value={props.durationMin} min={1} max={600} onChange={props.setDurationMin} />
    </div>
  );
}

function CustomConfig({ form, setForm, total }: { form: CustomMockForm; setForm: (f: CustomMockForm) => void; total: number }) {
  const set = (patch: Partial<CustomMockForm>) => setForm({ ...form, ...patch });
  const toggleSubject = (s: Subject) =>
    set({ subjects: form.subjects.includes(s) ? form.subjects.filter((x) => x !== s) : [...form.subjects, s] });
  const mixTotal = form.easyPct + form.mediumPct + form.hardPct;
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Subjects</Label>
        <div className="flex flex-wrap gap-2">
          {MOCK_SUBJECTS.map((s) => (
            <label key={s} className="flex cursor-pointer items-center space-x-2 rounded-lg border px-3 py-2">
              <Checkbox checked={form.subjects.includes(s)} onCheckedChange={() => toggleSubject(s)} />
              <span className="text-sm">{SUBJECT_LABELS[s]}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-4">
        <NumberField id="cu-count" label={`Questions (max ${total})`} value={form.count} min={1} max={Math.max(1, total)} onChange={(v) => set({ count: v, durationMin: v })} />
        <NumberField id="cu-dur" label="Duration (min)" value={form.durationMin} min={1} max={600} onChange={(v) => set({ durationMin: v })} />
      </div>
      <div className="space-y-1.5">
        <Label>Difficulty mix (%)</Label>
        <div className="flex flex-wrap gap-4">
          <NumberField id="cu-easy" label="Easy" value={form.easyPct} min={0} max={100} onChange={(v) => set({ easyPct: v })} />
          <NumberField id="cu-med" label="Medium" value={form.mediumPct} min={0} max={100} onChange={(v) => set({ mediumPct: v })} />
          <NumberField id="cu-hard" label="Hard" value={form.hardPct} min={0} max={100} onChange={(v) => set({ hardPct: v })} />
        </div>
        <p className={cn('text-xs', mixTotal === 100 ? 'text-muted-foreground' : 'text-amber-600 dark:text-amber-400')}>
          Adds up to {mixTotal}%{mixTotal === 100 ? ' — good.' : ' — will be scaled to 100%.'}
        </p>
      </div>
    </div>
  );
}
