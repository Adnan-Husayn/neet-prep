import { useEffect, useMemo, useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Eye, EyeOff, Play, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { db } from '@/db/database';
import { usePractice } from '@/store/practice';
import QuestionActions from '@/components/questions/QuestionActions';
import { SYLLABUS } from '@/data/syllabus';
import type { Difficulty, Question, Subject } from '@/types/content';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

/**
 * Question bank (spec Section 7): indexed, paginated browsing. Never renders
 * the full bank in the DOM — pages of 20 via Dexie offset/limit.
 */
export default function QuestionBank() {
  const [subject, setSubject] = useState<Subject | ''>('');
  const [chapter, setChapter] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Question | null>(null);
  const [reveal, setReveal] = useState(false);

  const bookmarkedIds = usePractice((s) => s.bookmarkedIds);
  const refreshBookmarks = usePractice((s) => s.refreshBookmarks);
  const startSingle = usePractice((s) => s.startSingle);

  const chapters = useMemo(() => {
    const list: Array<{ id: string; name: string; subject: Subject }> = [];
    for (const s of SYLLABUS)
      for (const u of s.units) for (const c of u.chapters) list.push({ id: c.id, name: c.name, subject: s.subject });
    return subject ? list.filter((c) => c.subject === subject) : list;
  }, [subject]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 250);
    return () => window.clearTimeout(id);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [subject, chapter, difficulty, bookmarkedOnly, debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        await refreshBookmarks();
        let coll = db.questions.filter((q) => !q.isPYQ);
        if (subject) coll = coll.filter((q) => q.subject === subject);
        if (chapter) coll = coll.filter((q) => q.chapter === chapter);
        if (difficulty) coll = coll.filter((q) => q.difficulty === difficulty);
        if (bookmarkedOnly) {
          const ids = new Set(usePractice.getState().bookmarkedIds);
          coll = coll.filter((q) => ids.has(q.id));
        }
        if (debouncedSearch) coll = coll.filter((q) => q.question.toLowerCase().includes(debouncedSearch));
        const count = await coll.count();
        const pageRows = await coll.offset(page * PAGE_SIZE).limit(PAGE_SIZE).toArray();
        if (!cancelled) {
          setTotal(count);
          setRows(pageRows);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, chapter, difficulty, bookmarkedOnly, debouncedSearch, page]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function openDetail(q: Question) {
    setDetail(q);
    setReveal(false);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Question bank</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {total} question{total === 1 ? '' : 's'} · page {page + 1} of {pageCount}
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions…" className="pl-9" aria-label="Search questions" />
          </div>
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Select value={subject || '__any'} onValueChange={(v) => { setSubject(v === '__any' ? '' : (v as Subject)); setChapter(''); }}>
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
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Difficulty</Label>
            <Select value={difficulty || '__any'} onValueChange={(v) => setDifficulty(v === '__any' ? '' : (v as Difficulty))}>
              <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__any">Any</SelectItem>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-xl border p-3">
            <Label htmlFor="bank-bookmarked">Bookmarked only</Label>
            <Switch id="bank-bookmarked" checked={bookmarkedOnly} onCheckedChange={setBookmarkedOnly} />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2" aria-live="polite">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              No questions match these filters. Try widening them.
            </CardContent>
          </Card>
        ) : (
          rows.map((q, i) => (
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
                <Bookmark
                  className={cn('h-4 w-4 shrink-0 text-muted-foreground', bookmarkedIds.has(q.id) && 'fill-current text-primary')}
                  aria-label={bookmarkedIds.has(q.id) ? 'Bookmarked' : 'Not bookmarked'}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="capitalize">{q.subject}</Badge>
                <Badge variant="outline">{q.chapter}</Badge>
                <Badge variant="outline" className="capitalize">{q.difficulty}</Badge>
              </div>
            </button>
          ))
        )}
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
            {page + 1} / {pageCount}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1} aria-label="Next page">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">Question</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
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
                  Practice this question
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
