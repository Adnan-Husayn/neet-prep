import { useEffect } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, BookOpenCheck, FileQuestion, Layers, NotebookPen, Shapes, Timer,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useSyllabus } from '@/store/syllabus';
import ChapterStatusBadge from '@/components/syllabus/ChapterStatusBadge';
import { CHAPTER_STATUS_META } from '@/lib/chapterStatus';
import type { ChapterStatus } from '@/types/content';
import { relativeTime } from '@/lib/time';

/**
 * Chapter detail page (spec Section 6): topics, status (computed + manual
 * override), accuracy/attempts/revision stats, and links into every feature
 * that touches the chapter: PYQs, questions, flashcards, revision, diagrams, notes.
 */
export default function ChapterPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const navigate = useNavigate();
  const loaded = useSyllabus((s) => s.loaded);
  const chapters = useSyllabus((s) => s.chapters);
  const load = useSyllabus((s) => s.load);
  const setOverride = useSyllabus((s) => s.setOverride);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6" aria-label="Loading chapter">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const vm = chapters.find((c) => c.chapter.id === chapterId);
  if (!vm) return <Navigate to="/syllabus" replace />;

  const q = `?chapter=${encodeURIComponent(vm.chapter.name)}`;
  const links = [
    { icon: FileQuestion, title: 'Practice questions', body: `${vm.counts.questions} questions`, href: `/practice${q}` },
    { icon: Timer, title: 'PYQs', body: vm.counts.pyqs > 0 ? `${vm.counts.pyqs} imported` : 'None imported yet', href: `/pyq${q}` },
    { icon: Layers, title: 'Flashcards', body: `${vm.counts.flashcards} cards`, href: `/flashcards${q}` },
    { icon: BookOpenCheck, title: 'Revision', body: vm.lastRevisedAt ? `Last revised ${relativeTime(vm.lastRevisedAt)}` : 'Not revised yet', href: `/revision${q}` },
    { icon: Shapes, title: 'Diagrams', body: `${vm.counts.diagrams} diagrams`, href: `/diagrams${q}` },
    { icon: NotebookPen, title: 'Notes', body: `${vm.counts.notes} notes`, href: `/notes${q}` },
  ];

  const statuses: ChapterStatus[] = ['not-started', 'learning', 'revising', 'strong', 'mastered'];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <Link to="/syllabus" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to syllabus
      </Link>

      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <span className="capitalize">{vm.subject}</span> · {vm.unit}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{vm.chapter.name}</h1>
          {vm.chapter.verify && (
            <Badge variant="outline" title="Syllabus inclusion needs verification against the official NMC syllabus">
              verify
            </Badge>
          )}
          {!vm.inCurrentSyllabus && (
            <Badge variant="warning" title="Removed from the NMC NEET-UG 2024 syllabus; excluded from practice, mocks, weak topics, recommendations and progress by default">
              Not in current syllabus
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ChapterStatusBadge status={vm.status} overridden={vm.overridden} />
          <span className="text-sm text-muted-foreground">{CHAPTER_STATUS_META[vm.status].hint}</span>
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-3 gap-4 p-4 sm:p-6">
          <div>
            <p className="text-2xl font-bold">{vm.attempts}</p>
            <p className="text-xs text-muted-foreground">attempts</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{vm.attempts > 0 ? `${Math.round(vm.accuracy * 100)}%` : '—'}</p>
            <p className="text-xs text-muted-foreground">accuracy</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{vm.lastRevisedAt ? relativeTime(vm.lastRevisedAt) : '—'}</p>
            <p className="text-xs text-muted-foreground">last revised</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Chapter status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="status-override">Status</Label>
          <Select
            value={vm.overridden ? vm.status : 'auto'}
            onValueChange={(v) => void setOverride(vm.chapter.id, !v || v === 'auto' ? null : (v as ChapterStatus))}
          >
            <SelectTrigger id="status-override" className="max-w-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Automatic (recommended)</SelectItem>
              {statuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {CHAPTER_STATUS_META[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {vm.overridden
              ? 'You set this manually — it stays until you switch back to Automatic.'
              : 'Computed from your attempts, accuracy and revision recency.'}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Topics</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 sm:grid-cols-2">
            {vm.chapter.topics.map((t) => (
              <li key={t.name} className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
                <span>{t.name}</span>
                {!t.inCurrentSyllabus && (
                  <Badge variant="warning" className="shrink-0">
                    Not in syllabus
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <section aria-label="Study this chapter">
        <h2 className="mb-3 text-lg font-semibold">Study this chapter</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((l) => (
            <button
              key={l.title}
              type="button"
              onClick={() => navigate(l.href)}
              className="rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <l.icon className="h-5 w-5 text-primary" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold">{l.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{l.body}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
