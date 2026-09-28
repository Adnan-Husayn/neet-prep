import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MOCK_SUBJECTS, SUBJECT_LABELS, useMocks } from '@/store/mocks';
import { db } from '@/db/database';
import { cn } from '@/lib/utils';
import {
  Bookmark, ChevronLeft, ChevronRight, Eraser, Flag, LayoutGrid, Send, Timer, X,
} from 'lucide-react';
import type { Question } from '@/types/content';

type PaletteState = 'not-visited' | 'not-answered' | 'answered' | 'marked' | 'answered-marked';

const STATE_LABEL: Record<PaletteState, string> = {
  'not-visited': 'Not visited',
  'not-answered': 'Not answered',
  answered: 'Answered',
  marked: 'Marked for review',
  'answered-marked': 'Answered and marked for review',
};

const STATE_CLASS: Record<PaletteState, string> = {
  'not-visited': 'bg-muted text-muted-foreground',
  'not-answered': 'bg-red-500/15 text-red-700 border-red-400 dark:text-red-300',
  answered: 'bg-green-500/15 text-green-700 border-green-500 dark:text-green-300',
  marked: 'bg-purple-500/15 text-purple-700 border-purple-500 dark:text-purple-300',
  'answered-marked': 'bg-purple-500/15 text-purple-700 border-purple-500 dark:text-purple-300',
};

/**
 * Mock exam interface (spec Section 10): CBT-style timer with 10-minute and
 * 1-minute warnings, auto-submit at zero, NTA-style palette, mark for review,
 * clear response, autosave that survives refresh. Correctness is never shown.
 */
export default function MockExam() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getMock = useMocks((s) => s.getMock);
  const saveProgress = useMocks((s) => s.saveProgress);
  const submitMock = useMocks((s) => s.submitMock);

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, number | null>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [visited, setVisited] = useState<string[]>([]);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [warned10, setWarned10] = useState(false);
  const [warned1, setWarned1] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const endsAtRef = useRef(0);
  const submitRef = useRef(false);
  const questionStartRef = useRef(Date.now());
  const timeByQuestionRef = useRef<Record<string, number>>({});
  const stateRef = useRef({ responses, marked, visited });

  const total = questions?.length ?? 0;
  const current = questions?.[index] ?? null;

  // Load the mock and its questions.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mock = await getMock(id);
      if (cancelled) return;
      if (!mock) { navigate('..'); return; }
      if (mock.status === 'completed') { navigate('result'); return; }
      if (mock.status === 'abandoned') { navigate('..'); return; }
      endsAtRef.current = mock.endsAt;
      const qs = await db.questions.bulkGet(mock.config.questionIds);
      const ordered = mock.config.questionIds
        .map((qid) => qs.find((q) => q?.id === qid))
        .filter((q): q is Question => !!q);
      setQuestions(ordered);
      setResponses(mock.responses);
      setMarked(mock.markedForReview);
      setVisited(mock.visited);
      stateRef.current = { responses: mock.responses, marked: mock.markedForReview, visited: mock.visited };
    })();
    return () => { cancelled = true; };
  }, [id, getMock, navigate]);

  const paletteState = useCallback((qid: string): PaletteState => {
    const s = stateRef.current;
    const answered = s.responses[qid] !== undefined && s.responses[qid] !== null;
    const isMarked = s.marked.includes(qid);
    const isVisited = s.visited.includes(qid);
    if (answered && isMarked) return 'answered-marked';
    if (answered) return 'answered';
    if (isMarked) return 'marked';
    if (isVisited) return 'not-answered';
    return 'not-visited';
  }, []);

  const counts = useMemo(() => {
    if (!questions) return null;
    const c = { answered: 0, notAnswered: 0, marked: 0, answeredMarked: 0, notVisited: 0 };
    for (const q of questions) {
      const st = paletteState(q.id);
      if (st === 'answered') c.answered += 1;
      else if (st === 'not-answered') c.notAnswered += 1;
      else if (st === 'marked') c.marked += 1;
      else if (st === 'answered-marked') c.answeredMarked += 1;
      else c.notVisited += 1;
    }
    return c;
  }, [questions, responses, marked, visited, paletteState]);

  // Timer: derived from the persisted endsAt so refreshes don't reset it.
  useEffect(() => {
    if (!questions) return;
    const tick = () => {
      const left = endsAtRef.current - Date.now();
      setRemainingMs(Math.max(0, left));
      if (left <= 10 * 60 * 1000 && left > 0) setWarned10(true);
      if (left <= 60 * 1000 && left > 0) setWarned1(true);
      if (left <= 0 && !submitRef.current) void doSubmit();
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const bankTime = useCallback(() => {
    const q = questions?.[index];
    if (q) {
      timeByQuestionRef.current[q.id] = (timeByQuestionRef.current[q.id] ?? 0) + (Date.now() - questionStartRef.current) / 1000;
    }
    questionStartRef.current = Date.now();
  }, [questions, index]);

  const goTo = useCallback((i: number) => {
    if (!questions || i < 0 || i >= questions.length) return;
    bankTime();
    const qid = questions[i]?.id;
    setIndex(i);
    if (qid) {
      setVisited((v) => {
        if (v.includes(qid)) return v;
        const nv = [...v, qid];
        stateRef.current = { ...stateRef.current, visited: nv };
        return nv;
      });
    }
    questionStartRef.current = Date.now();
  }, [questions, bankTime]);

  // Mark the first question visited on load.
  useEffect(() => {
    if (questions && questions.length > 0 && visited.length === 0) {
      const qid = questions[0]?.id;
      if (qid) {
        setVisited([qid]);
        stateRef.current = { ...stateRef.current, visited: [qid] };
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  // Debounced autosave (progress survives refresh / tab close).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const s = stateRef.current;
      void saveProgress(id, { responses: s.responses, markedForReview: s.marked, visited: s.visited });
    }, 500);
    return () => window.clearTimeout(t);
  }, [responses, marked, visited, id, saveProgress]);

  // Save on tab close.
  useEffect(() => {
    const handler = () => {
      const s = stateRef.current;
      void saveProgress(id, { responses: s.responses, markedForReview: s.marked, visited: s.visited });
    };
    window.addEventListener('pagehide', handler);
    return () => window.removeEventListener('pagehide', handler);
  }, [id, saveProgress]);

  const select = (opt: number) => {
    if (!current || submitting) return;
    setResponses((r) => {
      const nr = { ...r, [current.id]: opt };
      stateRef.current = { ...stateRef.current, responses: nr };
      return nr;
    });
  };

  const clearResponse = () => {
    if (!current || submitting) return;
    setResponses((r) => {
      const nr = { ...r };
      delete nr[current.id];
      stateRef.current = { ...stateRef.current, responses: nr };
      return nr;
    });
  };

  const toggleMark = () => {
    if (!current || submitting) return;
    setMarked((m) => {
      const nm = m.includes(current.id) ? m.filter((x) => x !== current.id) : [...m, current.id];
      stateRef.current = { ...stateRef.current, marked: nm };
      return nm;
    });
  };

  const doSubmit = useCallback(async () => {
    if (submitRef.current) return;
    submitRef.current = true;
    setSubmitting(true);
    bankTime();
    const s = stateRef.current;
    await saveProgress(id, { responses: s.responses, markedForReview: s.marked, visited: s.visited });
    const updated = await submitMock(id, timeByQuestionRef.current);
    if (updated) navigate('result');
    else { submitRef.current = false; setSubmitting(false); }
  }, [id, saveProgress, submitMock, navigate, bankTime]);

  const sections = useMemo(() => {
    if (!questions) return [];
    return MOCK_SUBJECTS.map((s) => ({
      subject: s,
      start: questions.findIndex((q) => q.subject === s),
    })).filter((x) => x.start >= 0);
  }, [questions]);

  const currentSection = current ? MOCK_SUBJECTS.find((s) => current.subject === s) : undefined;

  if (!questions) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6" aria-hidden>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="mt-4 h-64 w-full" />
      </div>
    );
  }

  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };
  const lowTime = remainingMs !== null && remainingMs <= 10 * 60 * 1000;

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
      {/* Timer header */}
      <div className="sticky top-0 z-10 -mx-4 border-b bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Timer className={cn('h-5 w-5', lowTime ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground')} aria-hidden />
            <span
              className={cn('text-xl font-bold tabular-nums', lowTime && 'text-red-600 dark:text-red-400')}
              role="timer"
              aria-label={`Time remaining ${remainingMs !== null ? fmt(remainingMs) : ''}`}
            >
              {remainingMs !== null ? fmt(remainingMs) : '--:--:--'}
            </span>
          </div>
          <p className="hidden truncate text-sm font-medium sm:block">
            {questions.length} questions
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setPaletteOpen(true)}>
              <LayoutGrid className="mr-2 h-4 w-4" aria-hidden /> Palette
            </Button>
            <Button size="sm" onClick={() => setConfirmSubmit(true)} disabled={submitting}>
              <Send className="mr-2 h-4 w-4" aria-hidden /> Submit
            </Button>
          </div>
        </div>
        {(warned10 || warned1) && remainingMs !== null && remainingMs > 0 && (
          <Alert variant={warned1 ? 'destructive' : 'default'} className="mt-2" role="alert">
            <AlertDescription>
              {warned1 ? 'Only 1 minute left. The test will auto-submit.' : '10 minutes left. Review marked questions.'}
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Section tabs */}
      <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Sections">
        {sections.map(({ subject, start }) => (
          <button
            key={subject}
            type="button"
            role="tab"
            aria-selected={currentSection === subject}
            onClick={() => goTo(start)}
            className={cn(
              'rounded-lg border px-4 py-2 text-sm font-medium',
              'focus-visible:outline-2 focus-visible:outline-ring',
              currentSection === subject ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:border-muted-foreground/40',
            )}
          >
            {SUBJECT_LABELS[subject]}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Question card */}
        <div>
          {current && (
            <Card>
              <CardContent className="p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold tabular-nums">Question {index + 1} of {total}</p>
                  <Badge variant="outline">{SUBJECT_LABELS[current.subject]}</Badge>
                </div>
                <p className="whitespace-pre-wrap text-base leading-relaxed">{current.question}</p>
                <div className="mt-5 space-y-2" role="radiogroup" aria-label={`Options for question ${index + 1}`}>
                  {current.options.map((opt, oi) => {
                    const selected = responses[current.id] === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => select(oi)}
                        disabled={submitting}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-lg border p-3 text-left transition',
                          'focus-visible:outline-2 focus-visible:outline-ring',
                          selected ? 'border-primary bg-primary/10' : 'bg-card hover:border-muted-foreground/40',
                        )}
                      >
                        <span className={cn(
                          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                          selected ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground',
                        )} aria-hidden>
                          {['A', 'B', 'C', 'D'][oi]}
                        </span>
                        <span className="text-sm leading-relaxed">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={clearResponse} disabled={submitting || responses[current.id] === undefined}>
                    <Eraser className="mr-2 h-4 w-4" aria-hidden /> Clear response
                  </Button>
                  <Button
                    variant={marked.includes(current.id) ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={toggleMark}
                    disabled={submitting}
                    aria-pressed={marked.includes(current.id)}
                  >
                    {marked.includes(current.id) ? <Bookmark className="mr-2 h-4 w-4" aria-hidden /> : <Flag className="mr-2 h-4 w-4" aria-hidden />}
                    {marked.includes(current.id) ? 'Marked' : 'Mark for review'}
                  </Button>
                </div>

                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <Button variant="outline" onClick={() => goTo(index - 1)} disabled={index === 0 || submitting}>
                    <ChevronLeft className="mr-1 h-4 w-4" aria-hidden /> Previous
                  </Button>
                  {index < total - 1 ? (
                    <Button onClick={() => goTo(index + 1)} disabled={submitting}>
                      Save &amp; Next <ChevronRight className="ml-1 h-4 w-4" aria-hidden />
                    </Button>
                  ) : (
                    <Button onClick={() => setConfirmSubmit(true)} disabled={submitting}>
                      <Send className="mr-2 h-4 w-4" aria-hidden /> Submit test
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Answers are saved automatically. Correctness is revealed only on the results screen.
          </p>
        </div>

        {/* Palette (desktop) */}
        <aside className="hidden lg:block" aria-label="Question palette">
          <PalettePanel
            questions={questions}
            paletteState={paletteState}
            index={index}
            goTo={(i) => goTo(i)}
            counts={counts}
          />
        </aside>
      </div>

      {/* Palette (mobile overlay) */}
      {paletteOpen && (
        <div className="fixed inset-0 z-20 bg-background/95 p-4 backdrop-blur lg:hidden" role="dialog" aria-modal="true" aria-label="Question palette">
          <div className="mx-auto max-w-md">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-semibold">Question palette</p>
              <Button variant="ghost" size="icon" onClick={() => setPaletteOpen(false)} aria-label="Close palette">
                <X className="h-5 w-5" aria-hidden />
              </Button>
            </div>
            <PalettePanel
              questions={questions}
              paletteState={paletteState}
              index={index}
              goTo={(i) => { goTo(i); setPaletteOpen(false); }}
              counts={counts}
            />
          </div>
        </div>
      )}

      {/* Submit confirmation */}
      <Dialog open={confirmSubmit} onOpenChange={setConfirmSubmit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit the test?</DialogTitle>
            <DialogDescription>
              This ends the test and scores it. You cannot change answers after submitting.
            </DialogDescription>
          </DialogHeader>
          {counts && (
            <ul className="space-y-1 text-sm">
              <li className="flex justify-between"><span>Answered</span><span className="font-semibold tabular-nums text-green-600 dark:text-green-400">{counts.answered + counts.answeredMarked}</span></li>
              <li className="flex justify-between"><span>Not answered</span><span className="font-semibold tabular-nums text-red-600 dark:text-red-400">{counts.notAnswered}</span></li>
              <li className="flex justify-between"><span>Marked for review</span><span className="font-semibold tabular-nums text-purple-600 dark:text-purple-400">{counts.marked + counts.answeredMarked}</span></li>
              <li className="flex justify-between"><span>Not visited</span><span className="font-semibold tabular-nums text-muted-foreground">{counts.notVisited}</span></li>
            </ul>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmSubmit(false)} disabled={submitting}>Keep working</Button>
            <Button onClick={() => { setConfirmSubmit(false); void doSubmit(); }} disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit test'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PalettePanel({ questions, paletteState, index, goTo, counts }: {
  questions: Question[];
  paletteState: (qid: string) => PaletteState;
  index: number;
  goTo: (i: number) => void;
  counts: { answered: number; notAnswered: number; marked: number; answeredMarked: number; notVisited: number } | null;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="grid max-h-[50vh] grid-cols-5 gap-1.5 overflow-y-auto lg:max-h-none" role="group" aria-label="Questions">
          {questions.map((q, i) => {
            const st = paletteState(q.id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Question ${i + 1}: ${STATE_LABEL[st]}`}
                aria-current={i === index ? 'true' : undefined}
                className={cn(
                  'relative flex h-9 items-center justify-center rounded-md border text-xs font-semibold tabular-nums',
                  'focus-visible:outline-2 focus-visible:outline-ring',
                  STATE_CLASS[st],
                  i === index && 'ring-2 ring-primary ring-offset-1',
                )}
              >
                {i + 1}
                {st === 'answered-marked' && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-600 text-[9px] text-white" aria-hidden>✓</span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5 border-t pt-3 text-xs">
          {(Object.keys(STATE_LABEL) as PaletteState[]).map((st) => (
            <div key={st} className="flex items-center gap-2">
              <span className={cn('flex h-5 w-8 items-center justify-center rounded border text-[10px] font-semibold', STATE_CLASS[st])} aria-hidden>
                {st === 'answered-marked' ? '✓' : ''}
              </span>
              <span className="text-muted-foreground">
                {STATE_LABEL[st]}
                {counts && ` — ${st === 'answered' ? counts.answered : st === 'not-answered' ? counts.notAnswered : st === 'marked' ? counts.marked : st === 'answered-marked' ? counts.answeredMarked : counts.notVisited}`}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
