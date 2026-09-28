import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MOCK_SUBJECTS, SUBJECT_LABELS, useMocks } from '@/store/mocks';
import { chapterBreakdown, rankAgainstPrevious, timeAnalysis } from '@/lib/mockScoring';
import { db } from '@/db/database';
import SaveButton from '@/components/library/SaveButton';
import { cn } from '@/lib/utils';
import { ArrowLeft, ArrowRight, CheckCircle2, Target, Timer, TrendingUp, XCircle } from 'lucide-react';
import type { Question, Subject } from '@/types/content';
import type { MockTest } from '@/types/mocks';

type ReviewFilter = 'all' | 'correct' | 'incorrect' | 'unattempted';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Mock results (spec Section 11): score, breakdowns, time analysis,
 * filterable question review, suggested revision actions.
 */
export default function MockResult() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getMock = useMocks((s) => s.getMock);
  const [mock, setMock] = useState<MockTest | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [history, setHistory] = useState<MockTest[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>('all');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const m = await getMock(id);
      if (cancelled) return;
      if (!m || m.status !== 'completed' || !m.result) { navigate('..'); return; }
      setMock(m);
      const qs = await db.questions.bulkGet(m.config.questionIds);
      const ordered = m.config.questionIds
        .map((qid) => qs.find((q) => q?.id === qid))
        .filter((q): q is Question => !!q);
      if (!cancelled) setQuestions(ordered);
      const all = await db.mocks.filter((x) => x.status === 'completed' && !!x.result).toArray();
      if (!cancelled) setHistory(all.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    })();
    return () => { cancelled = true; };
  }, [id, getMock, navigate]);

  const stats = useMemo(() => {
    if (!mock?.result) return null;
    const r = mock.result;
    const chapters = chapterBreakdown(questions, mock.responses);
    const rank = rankAgainstPrevious(
      history.filter((h) => h.id !== mock.id).map((h) => h.result?.score ?? 0),
      r.score,
    );
    const trend = history.map((h) => ({ name: h.config.name, score: h.result?.score ?? 0 }));
    return { r, chapters, rank, trend };
  }, [mock, questions, history]);

  if (!mock || !stats) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6" aria-hidden>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="mt-4 h-64 w-full" />
      </div>
    );
  }

  const { r } = stats;
  const weakChapters = stats.chapters.filter((c) => c.attempted >= 3 && c.accuracy < 0.6);
  const strongChapters = stats.chapters.filter((c) => c.attempted >= 3 && c.accuracy >= 0.8);

  const reviewItems = questions.map((q) => {
    const sel = mock.responses[q.id];
    const state: ReviewFilter = sel === null || sel === undefined ? 'unattempted' : sel === q.correctAnswer ? 'correct' : 'incorrect';
    return { q, sel, state };
  }).filter((x) => filter === 'all' || x.state === filter);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('..')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All mocks
      </Button>

      {/* Score hero */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 sm:p-8">
          <p className="text-sm font-medium text-muted-foreground">{mock.config.name}</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <p className="text-5xl font-bold tabular-nums tracking-tight">
              {r.score}
              <span className="text-xl font-normal text-muted-foreground"> / {r.maxScore}</span>
            </p>
            <RankBadge rank={stats.rank.rank} total={stats.rank.total} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="Correct" value={String(r.correct)} tone="text-green-600 dark:text-green-400" />
            <Stat label="Incorrect" value={String(r.incorrect)} tone="text-red-600 dark:text-red-400" />
            <Stat label="Unattempted" value={String(r.unattempted)} tone="text-muted-foreground" />
            <Stat label="Accuracy" value={`${Math.round(r.accuracy * 100)}%`} tone="" />
            <Stat label="Time used" value={formatMinutes(r.timeUsedSec)} tone="" />
          </div>
          {stats.trend.length > 1 && <TrendLine trend={stats.trend} currentId={mock.id} />}
        </CardContent>
      </Card>

      {/* Subject breakdown */}
      <section aria-label="Subject breakdown" className="mt-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Subject breakdown</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MOCK_SUBJECTS.map((s) => {
            const sb = r.subjectBreakdown[s];
            const max = Math.max(1, sb.correct + sb.incorrect + sb.unattempted) * 4;
            const sbPct = Math.max(0, Math.round((sb.score / max) * 100));
            return (
              <Card key={s}>
                <CardContent className="p-4">
                  <p className="font-medium">{SUBJECT_LABELS[s]}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{sb.score}<span className="text-sm font-normal text-muted-foreground"> / {max}</span></p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${SUBJECT_LABELS[s]} score ${sbPct} percent`}>
                    <div className={cn('h-full rounded-full', sb.score >= 0 ? 'bg-green-500' : 'bg-red-500')} style={{ width: `${Math.min(100, sbPct)}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                    {sb.correct} correct · {sb.incorrect} wrong · {sb.unattempted} skipped
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Difficulty + time */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-label="Difficulty breakdown">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Difficulty</h2>
          <Card><CardContent className="space-y-3 p-4">
            {(['easy', 'medium', 'hard'] as const).map((d) => {
              const db = r.difficultyBreakdown[d];
              return (
                <div key={d}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{d}</span>
                    <span className="tabular-nums text-muted-foreground">{db.correct}/{db.attempted} · {Math.round(db.accuracy * 100)}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(db.accuracy * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent></Card>
        </section>
        <TimeSection mock={mock} questions={questions} />
      </div>

      {/* Chapter breakdown */}
      {stats.chapters.length > 0 && (
        <section aria-label="Chapter breakdown" className="mt-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Chapters — weakest first</h2>
          <Card><CardContent className="divide-y p-0">
            {stats.chapters.slice(0, 12).map((c) => (
              <div key={c.chapter} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.chapter}</p>
                  <p className="text-xs text-muted-foreground">{SUBJECT_LABELS[c.subject]} · {c.attempted} attempted</p>
                </div>
                <span className={cn(
                  'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums',
                  c.accuracy >= 0.8 ? 'bg-green-500/15 text-green-700 dark:text-green-300'
                    : c.accuracy >= 0.6 ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-red-500/15 text-red-700 dark:text-red-300',
                )}>
                  {Math.round(c.accuracy * 100)}%
                </span>
              </div>
            ))}
          </CardContent></Card>
        </section>
      )}

      {/* Suggested revision */}
      {(weakChapters.length > 0 || strongChapters.length > 0) && (
        <section aria-label="Suggested revision" className="mt-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Suggested revision</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {weakChapters.slice(0, 4).map((c) => (
              <Card key={c.chapter} className="border-red-500/30">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <Target className="h-4 w-4 shrink-0 text-red-500" aria-hidden />
                      <span className="truncate">{c.chapter}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{Math.round(c.accuracy * 100)}% accuracy in this mock</p>
                  </div>
                  <Button size="sm" onClick={() => navigate(`/practice?chapter=${encodeURIComponent(c.chapter)}`)}>
                    Practice <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
                  </Button>
                </CardContent>
              </Card>
            ))}
            {weakChapters.length === 0 && strongChapters.slice(0, 2).map((c) => (
              <Card key={c.chapter}>
                <CardContent className="p-4">
                  <p className="text-sm font-medium">Solid on {c.chapter} — {Math.round(c.accuracy * 100)}%.</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Keep it warm with a quick revision before the next mock.</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Every incorrect answer was added to your Mistake Book automatically.
          </p>
        </section>
      )}

      {/* Question review */}
      <section aria-label="Question review" className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Question-by-question review</h2>
          <div className="flex gap-1" role="tablist" aria-label="Filter review">
            {(['all', 'correct', 'incorrect', 'unattempted'] as ReviewFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium capitalize',
                  'focus-visible:outline-2 focus-visible:outline-ring',
                  filter === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          {reviewItems.map(({ q, sel, state }, i) => (
            <Card key={q.id}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold tabular-nums">Q{i + 1} · {SUBJECT_LABELS[q.subject]} · {q.chapter}</p>
                  <div className="flex items-center gap-1">
                    <SaveButton kind="mock-question" refId={q.id} mockId={mock.id} label={`mock question ${i + 1}`} />
                    <Badge variant={state === 'correct' ? 'default' : state === 'incorrect' ? 'destructive' : 'outline'} className={cn(state === 'correct' && 'bg-green-600 hover:bg-green-600')}>
                    <span className="flex items-center gap-1">
                      {state === 'correct' && <CheckCircle2 className="h-3 w-3" aria-hidden />}
                      {state === 'incorrect' && <XCircle className="h-3 w-3" aria-hidden />}
                      {state === 'correct' ? 'Correct' : state === 'incorrect' ? 'Incorrect' : 'Unattempted'}
                    </span>
                  </Badge>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{q.question}</p>
                <div className="mt-3 space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const isCorrect = oi === q.correctAnswer;
                    const isSelected = sel === oi;
                    return (
                      <div
                        key={oi}
                        className={cn(
                          'flex items-start gap-2 rounded-lg border px-3 py-2 text-sm',
                          isCorrect ? 'border-green-500 bg-green-500/10'
                            : isSelected ? 'border-red-500 bg-red-500/10'
                            : 'border-transparent bg-muted/40',
                        )}
                      >
                        <span className="font-semibold tabular-nums">{OPTION_LETTERS[oi]}.</span>
                        <span className="flex-1">{opt}</span>
                        {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" aria-label="Correct answer" />}
                        {isSelected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-label="Your answer" />}
                      </div>
                    );
                  })}
                </div>
                {state !== 'correct' && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Your answer: </span>
                    {sel === null || sel === undefined ? 'Not attempted' : `${OPTION_LETTERS[sel]} — ${q.options[sel]}`}
                  </p>
                )}
                <details className="mt-3 rounded-lg bg-muted/40 p-3 text-sm">
                  <summary className="cursor-pointer font-medium">Explanation</summary>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{q.explanation}</p>
                </details>
              </CardContent>
            </Card>
          ))}
          {reviewItems.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Nothing in this category.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-0.5 text-xl font-bold tabular-nums', tone)}>{value}</p>
    </div>
  );
}

function formatMinutes(sec: number): string {
  const m = Math.floor(sec / 60);
  return `${m}m ${Math.round(sec % 60)}s`;
}

function RankBadge({ rank, total }: { rank: number; total: number }) {
  const best = rank === 1 && total > 1;
  return (
    <Badge variant="secondary" className="text-sm">
      {best && <TrendingUp className="mr-1 h-4 w-4" aria-hidden />}
      {rank === 1 ? 'Personal best' : `Rank #${rank} of ${total}`}
    </Badge>
  );
}

function TrendLine({ trend }: { trend: { name: string; score: number }[]; currentId: string }) {
  const max = Math.max(...trend.map((t) => t.score), 1);
  return (
    <div className="mt-5" aria-label="Score trend across mocks">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Score trend</p>
      <div className="flex h-20 items-end gap-1.5" role="img" aria-label={`Scores: ${trend.map((t) => t.score).join(', ')}`}>
        {trend.map((t, i) => (
          <div key={`${t.name}-${i}`} className={cn('flex flex-1 flex-col items-center gap-1', i === trend.length - 1 && 'opacity-100')} title={`${t.name}: ${t.score}`}>
            <span className="text-[10px] tabular-nums text-muted-foreground">{t.score}</span>
            <div
              className={cn('w-full rounded-t', i === trend.length - 1 ? 'bg-primary' : 'bg-primary/40')}
              style={{ height: `${Math.max(4, (t.score / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function TimeSection({ mock, questions }: { mock: MockTest; questions: Question[] }) {
  const [times, setTimes] = useState<Record<string, number>>({});
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const attempts = await db.attempts.where('mockId').equals(mock.id).toArray();
      if (cancelled) return;
      const map: Record<string, number> = {};
      for (const a of attempts) map[a.questionId] = a.timeSpentSec;
      setTimes(map);
    })();
    return () => { cancelled = true; };
  }, [mock.id]);

  const analysis = useMemo(() => timeAnalysis(questions, times), [questions, times]);

  return (
    <section aria-label="Time analysis">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Time analysis</h2>
      <Card><CardContent className="space-y-2 p-4">
        <p className="flex items-center gap-2 text-sm">
          <Timer className="h-4 w-4 text-muted-foreground" aria-hidden />
          Average <strong className="tabular-nums">{Math.round(analysis.overallAvgSec)}s</strong> per question
        </p>
        {MOCK_SUBJECTS.map((s: Subject) => {
          const avg = analysis.perSubjectAvgSec[s];
          if (avg <= 0) return null;
          return (
            <div key={s} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{SUBJECT_LABELS[s]}</span>
              <span className="tabular-nums">{Math.round(avg)}s / question</span>
            </div>
          );
        })}
        {analysis.slowQuestions.length > 0 && (
          <div className="border-t pt-2">
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              {analysis.slowQuestions.length} question{analysis.slowQuestions.length > 1 ? 's' : ''} took over twice the subject average:
            </p>
            <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {analysis.slowQuestions.slice(0, 5).map((sq) => {
                const q = questions.find((x) => x.id === sq.questionId);
                return <li key={sq.questionId} className="tabular-nums">{q?.chapter ?? sq.subject} — {sq.seconds}s</li>;
              })}
            </ul>
          </div>
        )}
      </CardContent></Card>
    </section>
  );
}
