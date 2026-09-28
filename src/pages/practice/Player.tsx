import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Flag, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { usePractice } from '@/store/practice';
import QuestionCard from '@/components/questions/QuestionCard';
import QuestionActions from '@/components/questions/QuestionActions';
import { cn } from '@/lib/utils';

/** Session player: question card, per-question timer, keyboard shortcuts, feedback panel. */
export default function Player() {
  const phase = usePractice((s) => s.phase);
  const config = usePractice((s) => s.config);
  const questions = usePractice((s) => s.questions);
  const index = usePractice((s) => s.index);
  const selected = usePractice((s) => s.selected);
  const submitted = usePractice((s) => s.submitted);
  const timeLeft = usePractice((s) => s.timeLeft);
  const selectOption = usePractice((s) => s.selectOption);
  const submitCurrent = usePractice((s) => s.submitCurrent);
  const goTo = usePractice((s) => s.goTo);
  const next = usePractice((s) => s.next);
  const prev = usePractice((s) => s.prev);
  const tick = usePractice((s) => s.tick);
  const finishSession = usePractice((s) => s.finishSession);
  const toggleBookmark = usePractice((s) => s.toggleBookmark);
  const reset = usePractice((s) => s.reset);

  // Per-question countdown.
  useEffect(() => {
    if (phase !== 'playing' || timeLeft === null) return;
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase, timeLeft === null, index, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rapid mode: auto-advance shortly after reveal.
  const revealed = config?.immediateFeedback && submitted[index];
  useEffect(() => {
    if (!revealed || !config?.autoAdvance) return;
    const id = window.setTimeout(() => {
      if (index < questions.length - 1) next();
      else void finishSession();
    }, 1500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, index]);

  // Keyboard shortcuts: 1–4 / A–D select, Enter submit/next, S bookmark.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      if (k === 's') {
        // Bookmark shortcut (S for "save").
        e.preventDefault();
        const q = questions[index];
        if (q) void toggleBookmark(q.id);
        return;
      }
      if (['1', '2', '3', '4', 'a', 'b', 'c', 'd'].includes(k)) {
        const map: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        const opt = map[k];
        if (opt !== undefined && !revealed) {
          e.preventDefault();
          selectOption(opt);
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (revealed) {
          if (index < questions.length - 1) next();
          else void finishSession();
        } else if (config?.immediateFeedback) {
          void submitCurrent();
        } else {
          if (index < questions.length - 1) next();
          else void finishSession();
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, index, questions, config, selectOption, submitCurrent, next, finishSession, toggleBookmark]);

  if (phase !== 'playing' || !config || questions.length === 0) return null;
  const q = questions[index];
  if (!q) return null;
  const isLast = index === questions.length - 1;
  const currentSelected = selected[index] ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold">{config.title}</h1>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Question {index + 1} of {questions.length}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {timeLeft !== null && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm font-semibold tabular-nums',
                timeLeft <= 10 && 'border-red-500 text-red-600 dark:text-red-400',
              )}
              role="timer"
              aria-label={`${timeLeft} seconds left`}
            >
              <Timer className="h-4 w-4" aria-hidden="true" />
              {timeLeft}s
            </span>
          )}
          <Button variant="ghost" size="sm" onClick={reset}>
            End
          </Button>
        </div>
      </div>

      <Progress value={((index + 1) / questions.length) * 100} aria-label="Session progress" />

      {!config.immediateFeedback && (
        <div className="flex flex-wrap gap-1.5" role="navigation" aria-label="Question palette">
          {questions.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to question ${i + 1}${selected[i] !== null ? ', answered' : ''}`}
              aria-current={i === index}
              className={cn(
                'h-9 w-9 rounded-md border text-xs font-semibold tabular-nums',
                'focus-visible:outline-2 focus-visible:outline-ring',
                i === index && 'border-primary ring-1 ring-primary',
                selected[i] !== null && i !== index && 'bg-primary/10 border-primary/40',
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="p-4 sm:p-6">
          <QuestionCard
            question={q}
            selected={currentSelected}
            revealed={!!revealed}
            onSelect={selectOption}
          />

          {revealed && (
            <div className="mt-4 space-y-3">
              <Separator />
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm font-semibold">Explanation</p>
                <p className="mt-1 text-sm leading-relaxed">{q.explanation}</p>
                {q.concept && (
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">Concept: </span>
                    {q.concept}
                  </p>
                )}
              </div>
              <QuestionActions question={q} />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" onClick={prev} disabled={index === 0}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Prev
        </Button>
        {config.immediateFeedback ? (
          revealed ? (
            <Button onClick={() => (isLast ? void finishSession() : next())}>
              {isLast ? 'See results' : 'Next'}
              {!isLast && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          ) : (
            <Button onClick={() => void submitCurrent()} disabled={currentSelected === null}>
              Submit
            </Button>
          )
        ) : isLast ? (
          <Button onClick={() => void finishSession()}>
            <Flag className="h-4 w-4" aria-hidden="true" />
            Finish session
          </Button>
        ) : (
          <Button onClick={next}>
            Next
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {!config.immediateFeedback && (
        <p className="text-center text-xs text-muted-foreground">
          Exam mode — answers stay hidden until you finish.
        </p>
      )}
    </div>
  );
}
