import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useSyllabus } from '@/store/syllabus';
import { useSettings } from '@/store/settings';
import ChapterStatusBadge from '@/components/syllabus/ChapterStatusBadge';
import { SYLLABUS } from '@/data/syllabus';

/**
 * Syllabus overview (spec Section 6): Subject → Unit → Chapter with
 * per-chapter status, accuracy and attempt counts.
 */
export default function SyllabusPage() {
  const loaded = useSyllabus((s) => s.loaded);
  const chapters = useSyllabus((s) => s.chapters);
  const load = useSyllabus((s) => s.load);
  const settingsLoaded = useSettings((s) => s.loaded);
  const settings = useSettings((s) => s.settings);
  const loadSettings = useSettings((s) => s.load);

  useEffect(() => {
    void load();
    void loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loaded || !settingsLoaded) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6" aria-label="Loading syllabus">
        <Skeleton className="h-9 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  const byId = new Map(chapters.map((c) => [c.chapter.id, c]));
  // Out-of-syllabus chapters are excluded from syllabus progress by default;
  // they still show below with a badge (re-includable in Settings → Study).
  const includeOut = settings?.includeOutOfSyllabus ?? false;
  const inScope = chapters.filter((c) => includeOut || c.inCurrentSyllabus);
  const mastered = inScope.filter((c) => c.status === 'mastered').length;
  const started = inScope.filter((c) => c.status !== 'not-started').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Syllabus</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {started} of {inScope.length} chapters started · {mastered} mastered
        </p>
        {inScope.length > 0 && (
          <Progress value={(started / inScope.length) * 100} className="mt-3 max-w-md" aria-label="Chapters started" />
        )}
      </div>

      {SYLLABUS.map((subj) => (
        <section key={subj.subject} aria-label={subj.subject}>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold capitalize">
            <BookOpen className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            {subj.subject}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subj.units.flatMap((unit) =>
              unit.chapters.map((ch) => {
                const vm = byId.get(ch.id);
                return (
                  <Link
                    key={ch.id}
                    to={`/syllabus/${ch.id}`}
                    className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold group-hover:underline">{ch.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{unit.name}</p>
                        {!ch.inCurrentSyllabus && (
                          <Badge variant="warning" className="mt-1">
                            Not in current syllabus
                          </Badge>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      {vm ? (
                        <>
                          <ChapterStatusBadge status={vm.status} overridden={vm.overridden} />
                          <span className="text-xs text-muted-foreground">
                            {vm.attempts > 0
                              ? `${Math.round(vm.accuracy * 100)}% · ${vm.attempts} attempts`
                              : 'No attempts yet'}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </Link>
                );
              }),
            )}
          </div>
        </section>
      ))}

      {chapters.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Chapter data couldn't be loaded. Your progress is safe — try reloading the page.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
