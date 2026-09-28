import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { db } from '@/db/database';
import { MISTAKE_CATEGORIES, type Mistake, type MistakeCategory } from '@/types/notes';
import { cn } from '@/lib/utils';
import { BookOpenCheck, Target } from 'lucide-react';
import type { Question } from '@/types/content';

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Mistake book (spec Section 16): auto-collected from wrong answers,
 * editable category + "why I got it wrong", resolved after two correct
 * answers on separate days, category/chapter analytics.
 */
export default function MistakesPage() {
  const navigate = useNavigate();
  const [mistakes, setMistakes] = useState<Mistake[] | null>(null);
  const [questions, setQuestions] = useState<Map<string, Question>>(new Map());
  const [tab, setTab] = useState<'active' | 'resolved'>('active');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Mistake | null>(null);

  useEffect(() => {
    void (async () => {
      const [ms, qs] = await Promise.all([db.mistakes.toArray(), db.questions.toArray()]);
      setMistakes(ms.sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
      setQuestions(new Map(qs.map((q) => [q.id, q])));
    })();
  }, []);

  const chapters = useMemo(() => {
    const s = new Set<string>();
    for (const m of mistakes ?? []) {
      const q = questions.get(m.questionId);
      if (q) s.add(q.chapter);
    }
    return [...s].sort();
  }, [mistakes, questions]);

  const filtered = useMemo(() => {
    return (mistakes ?? []).filter((m) => {
      if (tab === 'active' ? m.resolved : !m.resolved) return false;
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'untagged' ? m.category !== null : m.category !== categoryFilter) return false;
      }
      if (chapterFilter !== 'all' && questions.get(m.questionId)?.chapter !== chapterFilter) return false;
      return true;
    });
  }, [mistakes, questions, tab, categoryFilter, chapterFilter]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of mistakes ?? []) {
      if (m.resolved) continue;
      counts.set(m.category ?? 'untagged', (counts.get(m.category ?? 'untagged') ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [mistakes]);

  const chapterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of mistakes ?? []) {
      if (m.resolved) continue;
      const ch = questions.get(m.questionId)?.chapter ?? 'Unknown';
      counts.set(ch, (counts.get(ch) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [mistakes, questions]);

  const activeCount = (mistakes ?? []).filter((m) => !m.resolved).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Mistake Book</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every wrong answer lands here automatically. A mistake leaves the active queue after you
          answer it correctly on two separate days.
        </p>
      </div>

      {mistakes === null ? (
        <Skeleton className="h-48 w-full" aria-hidden />
      ) : mistakes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <BookOpenCheck className="h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="max-w-sm text-sm text-muted-foreground">
              No mistakes yet — a clean slate. Wrong answers from practice, PYQs, and mocks will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {(categoryCounts.length > 0 || chapterCounts.length > 0) && (
            <div className="mb-6 grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">By category</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {categoryCounts.map(([cat, n]) => (
                    <div key={cat} className="flex items-center justify-between text-sm">
                      <span>{MISTAKE_CATEGORIES.find((c) => c.value === cat)?.label ?? 'Untagged'}</span>
                      <span className="font-semibold tabular-nums">{n}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">Top chapters</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {chapterCounts.map(([ch, n]) => (
                    <div key={ch} className="flex items-center justify-between text-sm">
                      <span className="truncate">{ch}</span>
                      <span className="font-semibold tabular-nums">{n}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-lg border p-1" role="group" aria-label="Mistake status">
              {(['active', 'resolved'] as const).map((t) => (
                <Button
                  key={t}
                  variant={tab === t ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setTab(t)}
                  aria-pressed={tab === t}
                  className="capitalize"
                >
                  {t} {t === 'active' && <span className="ml-1 tabular-nums">({activeCount})</span>}
                </Button>
              ))}
            </div>
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v ?? 'all')}>
              <SelectTrigger className="w-44" aria-label="Filter by category"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="untagged">Untagged</SelectItem>
                {MISTAKE_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={chapterFilter} onValueChange={(v) => setChapterFilter(v ?? 'all')}>
              <SelectTrigger className="w-48" aria-label="Filter by chapter"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All chapters</SelectItem>
                {chapters.map((ch) => <SelectItem key={ch} value={ch}>{ch}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                {tab === 'resolved' ? 'Nothing resolved yet — keep practising.' : 'No mistakes match these filters.'}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {filtered.map((m) => {
                const q = questions.get(m.questionId);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelected(m)}
                    className={cn(
                      'block w-full rounded-xl border bg-card p-4 text-left shadow-sm transition hover:shadow',
                      'focus-visible:outline-2 focus-visible:outline-ring',
                    )}
                  >
                    <p className="line-clamp-2 text-sm font-medium">{q?.question ?? 'Question unavailable'}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {q && <Badge variant="outline">{q.chapter}</Badge>}
                      <Badge variant="secondary">
                        {m.category ? MISTAKE_CATEGORIES.find((c) => c.value === m.category)?.label : 'Untagged'}
                      </Badge>
                      {m.resolved && <Badge className="bg-green-600">Resolved</Badge>}
                      {!m.resolved && m.correctStreak > 0 && (
                        <Badge variant="outline">1 of 2 correct days</Badge>
                      )}
                      <span className="text-muted-foreground">
                        {m.selectedAnswer !== null && <>you picked {LETTERS[m.selectedAnswer]} · </>}
                        answer {LETTERS[m.correctAnswer]}
                      </span>
                    </div>
                    {m.note && <p className="mt-2 line-clamp-1 text-xs italic text-muted-foreground">“{m.note}”</p>}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      <MistakeDetailDialog
        mistake={selected}
        question={selected ? questions.get(selected.questionId) : undefined}
        onClose={() => setSelected(null)}
        onSaved={async () => {
          const ms = await db.mistakes.toArray();
          setMistakes(ms.sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
          setSelected(null);
        }}
        onPractice={(chapter) => navigate(`/practice?chapter=${encodeURIComponent(chapter)}`)}
      />
    </div>
  );
}

function MistakeDetailDialog({ mistake, question, onClose, onSaved, onPractice }: {
  mistake: Mistake | null;
  question: Question | undefined;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onPractice: (chapter: string) => void;
}) {
  const [category, setCategory] = useState<string>('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (mistake) {
      setCategory(mistake.category ?? '');
      setNote(mistake.note ?? '');
    }
  }, [mistake]);

  async function save() {
    if (!mistake) return;
    await db.mistakes.update(mistake.id, {
      category: (category || null) as MistakeCategory | null,
      note: note.trim(),
    });
    await onSaved();
  }

  return (
    <Dialog open={mistake !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Mistake review</DialogTitle>
        </DialogHeader>
        {mistake && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium">{question?.question ?? 'Question unavailable'}</p>
              {question && (
                <div className="mt-2 space-y-1.5">
                  {question.options.map((opt, i) => (
                    <div
                      key={i}
                      className={cn(
                        'rounded-lg border px-3 py-2 text-sm',
                        i === question.correctAnswer && 'border-green-500 bg-green-500/10',
                        i === mistake.selectedAnswer && i !== question.correctAnswer && 'border-red-500 bg-red-500/10',
                      )}
                    >
                      <span className="font-semibold">{LETTERS[i]}.</span> {opt}
                    </div>
                  ))}
                </div>
              )}
              {question?.explanation && (
                <p className="mt-2 text-xs text-muted-foreground">{question.explanation}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-cat">Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "")}>
                <SelectTrigger id="m-cat"><SelectValue placeholder="Pick a category" /></SelectTrigger>
                <SelectContent>
                  {MISTAKE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-note">Why I got it wrong</Label>
              <Textarea
                id="m-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="What tripped you up? Write it in your own words."
              />
            </div>
            {!mistake.resolved && (
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                {mistake.correctStreak === 0
                  ? 'Answer this correctly on two separate days to resolve it.'
                  : 'One more correct answer on a different day resolves this.'}
              </p>
            )}
          </div>
        )}
        <DialogFooter className="gap-2">
          {question && (
            <Button variant="outline" onClick={() => onPractice(question.chapter)}>
              Practise this chapter
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
