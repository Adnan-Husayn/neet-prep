import { useEffect, useMemo, useState } from 'react';
import { Archive, ChevronLeft, ChevronRight, Eye, EyeOff, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { db } from '@/db/database';
import { computePyqStats } from '@/lib/pyqAnalytics';
import { usePractice } from '@/store/practice';
import QuestionActions from '@/components/questions/QuestionActions';
import PyqImport from './PyqImport';
import type { Difficulty, Question, Subject } from '@/types/content';
import type { Attempt } from '@/types/activity';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

type AttemptFilter = 'all' | 'attempted' | 'unattempted';
type VerdictFilter = 'all' | 'correct' | 'incorrect';

/** PYQ Vault (spec Section 9). Ships empty; everything here comes from your own imports. */
export default function PyqVault() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [showImport, setShowImport] = useState(false);

  const [year, setYear] = useState('');
  const [subject, setSubject] = useState<Subject | ''>('');
  const [chapter, setChapter] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');
  const [attemptFilter, setAttemptFilter] = useState<AttemptFilter>('all');
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<Question | null>(null);
  const [reveal, setReveal] = useState(false);

  const startSingle = usePractice((s) => s.startSingle);

  const load = async () => {
    setLoading(true);
    try {
      const [qs, as] = await Promise.all([
        db.questions.filter((q) => q.isPYQ).toArray(),
        db.attempts.toArray(),
      ]);
      setQuestions(qs.sort((a, b) => (b.year ?? 0) - (a.year ?? 0)));
      setAttempts(as);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => computePyqStats(questions, attempts), [questions, attempts]);

  const years = useMemo(() => [...new Set(questions.map((q) => q.year).filter((y): y is number => y !== undefined))].sort((a, b) => b - a), [questions]);
  const chapters = useMemo(() => [...new Set(questions.map((q) => q.chapter))].sort(), [questions]);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (year && String(q.year) !== year) return false;
      if (subject && q.subject !== subject) return false;
      if (chapter && q.chapter !== chapter) return false;
      if (difficulty && q.difficulty !== difficulty) return false;
      const attempted = stats.attemptedIds.has(q.id);
      if (attemptFilter === 'attempted' && !attempted) return false;
      if (attemptFilter === 'unattempted' && attempted) return false;
      if (verdictFilter !== 'all') {
        const v = stats.latestVerdict.get(q.id);
        if (verdictFilter === 'correct' && v !== true) return false;
        if (verdictFilter === 'incorrect' && v !== false) return false;
      }
      return true;
    });
  }, [questions, year, subject, chapter, difficulty, attemptFilter, verdictFilter, stats]);

  useEffect(() => setPage(0), [year, subject, chapter, difficulty, attemptFilter, verdictFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  function openDetail(q: Question) {
    setDetail(q);
    setReveal(false);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <p className="py-8 text-center text-sm text-muted-foreground" role="status">Loading your vault…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">PYQ Vault</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Previous-year questions, imported by you. We never ship official exam questions.
          </p>
        </div>
        <Button variant="outline" onClick={() => setShowImport((v) => !v)} aria-expanded={showImport}>
          {showImport ? 'Hide import' : questions.length === 0 ? 'Import PYQs' : 'Import more'}
        </Button>
      </div>

      {showImport && <PyqImport onImported={() => { setShowImport(false); void load(); }} />}

      {questions.length === 0 && !showImport ? (
        <Card>
          <CardContent className="flex flex-col items-center p-8 text-center sm:p-12">
            <Archive className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold">Your vault is empty</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Import a JSON file of previous-year questions you have collected — from books, coaching material, or
              your own notes — and track your accuracy by year and chapter here. Nothing here is pre-loaded.
            </p>
            <Button className="mt-6" onClick={() => setShowImport(true)}>
              Import your first PYQs
            </Button>
          </CardContent>
        </Card>
      ) : questions.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold tabular-nums">{questions.length}</p>
                <p className="text-xs text-muted-foreground">imported</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold tabular-nums">{stats.solved}</p>
                <p className="text-xs text-muted-foreground">solved</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold tabular-nums">{Math.round(stats.overallAccuracy * 100)}%</p>
                <p className="text-xs text-muted-foreground">accuracy</p>
              </CardContent>
            </Card>
          </div>

          {stats.byYear.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Accuracy by year</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {stats.byYear.map((y) => (
                  <div key={y.year} className="flex items-center gap-3">
                    <span className="w-12 shrink-0 text-sm font-semibold tabular-nums">{y.year}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${y.year}: ${Math.round(y.accuracy * 100)}% accuracy over ${y.attempted} attempts`}>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(y.accuracy * 100)}%` }} />
                    </div>
                    <span className="w-24 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                      {Math.round(y.accuracy * 100)}% · {y.attempted}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {stats.chapterFrequency.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Chapter frequency across imported years</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm">
                  {stats.chapterFrequency.slice(0, 10).map((c) => (
                    <li key={c.chapter} className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate">{c.chapter}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {c.count} Q{c.count === 1 ? '' : 's'} · {c.years.join(', ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
              <div className="space-y-1.5">
                <Label>Year</Label>
                <Select value={year || '__any'} onValueChange={(v) => setYear(!v || v === '__any' ? '' : v)}>
                  <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__any">Any</SelectItem>
                    {years.map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Select value={subject || '__any'} onValueChange={(v) => { setSubject(!v || v === '__any' ? '' : (v as Subject)); setChapter(''); }}>
                  <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__any">Any</SelectItem>
                    <SelectItem value="physics">Physics</SelectItem>
                    <SelectItem value="chemistry">Chemistry</SelectItem>
                    <SelectItem value="botany">Botany</SelectItem>
                    <SelectItem value="zoology">Zoology</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Chapter</Label>
                <Select value={chapter || '__any'} onValueChange={(v) => setChapter(!v || v === '__any' ? '' : v)}>
                  <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__any">Any</SelectItem>
                    {chapters.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select value={difficulty || '__any'} onValueChange={(v) => setDifficulty(!v || v === '__any' ? '' : (v as Difficulty))}>
                  <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__any">Any</SelectItem>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={attemptFilter} onValueChange={(v) => setAttemptFilter((v as AttemptFilter) ?? 'all')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="attempted">Attempted</SelectItem>
                    <SelectItem value="unattempted">Unattempted</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Verdict</Label>
                <Select value={verdictFilter} onValueChange={(v) => setVerdictFilter((v as VerdictFilter) ?? 'all')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="correct">Correct</SelectItem>
                    <SelectItem value="incorrect">Incorrect</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <p className="text-sm text-muted-foreground" aria-live="polite">
            {filtered.length} question{filtered.length === 1 ? '' : 's'} · page {page + 1} of {pageCount}
          </p>

          <div className="space-y-2">
            {pageRows.map((q, i) => {
              const verdict = stats.latestVerdict.get(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => openDetail(q)}
                  className="w-full rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 flex-1 text-sm">
                      <span className="mr-2 tabular-nums text-muted-foreground">{page * PAGE_SIZE + i + 1}.</span>
                      {q.question}
                    </p>
                    {verdict !== undefined && (
                      <Badge variant={verdict ? 'default' : 'destructive'} className="shrink-0">
                        {verdict ? 'Correct' : 'Incorrect'}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge className="shrink-0">{q.source}</Badge>
                    <Badge variant="secondary" className="capitalize">{q.subject}</Badge>
                    <Badge variant="outline">{q.chapter}</Badge>
                    <Badge variant="outline" className="capitalize">{q.difficulty}</Badge>
                  </div>
                </button>
              );
            })}
            {pageRows.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                  No PYQs match these filters. Try widening them.
                </CardContent>
              </Card>
            )}
          </div>

          {pageCount > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <span className="text-sm tabular-nums text-muted-foreground">{page + 1} / {pageCount}</span>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1} aria-label="Next page">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">PYQ detail</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge className="text-sm">{detail.source}</Badge>
                  <Badge variant="secondary" className="capitalize">{detail.subject}</Badge>
                  <Badge variant="outline">{detail.chapter}</Badge>
                  <Badge variant="outline">{detail.topic}</Badge>
                  <Badge variant="outline" className="capitalize">{detail.difficulty}</Badge>
                </div>
                <p className="text-sm font-medium leading-relaxed">{detail.question}</p>
                <div className="grid gap-1.5">
                  {detail.options.map((opt, i) => (
                    <div
                      key={i}
                      className={cn(
                        'rounded-lg border p-2.5 text-sm',
                        reveal && i === detail.correctAnswer && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40',
                      )}
                    >
                      <span className="mr-2 font-bold text-muted-foreground">{'ABCD'[i]}.</span>
                      {opt}
                      {reveal && i === detail.correctAnswer && (
                        <span className="ml-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Correct</span>
                      )}
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" onClick={() => setReveal((v) => !v)} aria-expanded={reveal}>
                  {reveal ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  {reveal ? 'Hide answer' : 'Reveal answer'}
                </Button>
                {reveal && (
                  <div className="rounded-xl bg-muted p-3 text-sm">
                    <p>{detail.explanation}</p>
                    {detail.concept && (
                      <p className="mt-1"><span className="font-semibold">Concept: </span>{detail.concept}</p>
                    )}
                  </div>
                )}
                <QuestionActions question={detail} />
                <Button onClick={() => { setDetail(null); void startSingle(detail.id); }} className="w-full">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Practice this PYQ
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
