import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useMocks } from '@/store/mocks';
import { relativeTime } from '@/lib/time';
import { cn } from '@/lib/utils';
import { ClipboardList, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { MockTest } from '@/types/mocks';

/**
 * Mock hub (spec Section 10): resume in-progress mocks, browse history,
 * start a new mock.
 */
export default function MockHub() {
  const navigate = useNavigate();
  const mocks = useMocks((s) => s.mocks);
  const loaded = useMocks((s) => s.loaded);
  const loadMocks = useMocks((s) => s.loadMocks);
  const abandonMock = useMocks((s) => s.abandonMock);
  const [confirmAbandon, setConfirmAbandon] = useState<string | null>(null);

  useEffect(() => {
    void loadMocks();
  }, [loadMocks]);

  const inProgress = mocks.filter((m) => m.status === 'in-progress');
  const history = mocks.filter((m) => m.status !== 'in-progress');

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mock Tests</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Full NEET pattern: 180 questions, 180 minutes, +4 / −1 / 0.
          </p>
        </div>
        <Button onClick={() => navigate('new')}>
          <Plus className="mr-2 h-4 w-4" aria-hidden /> New mock
        </Button>
      </div>

      {!loaded ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <>
          {inProgress.length > 0 && (
            <section aria-label="In-progress mocks" className="mb-8">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Resume
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {inProgress.map((m) => (
                  <Card key={m.id} className="border-primary/40">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-base">{m.config.name}</CardTitle>
                        <Badge variant="secondary">In progress</Badge>
                      </div>
                      <CardDescription>
                        {m.config.questionIds.length} questions · started {relativeTime(m.startedAt)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-2">
                      <Button size="sm" onClick={() => navigate(m.id)}>
                        <Play className="mr-2 h-4 w-4" aria-hidden /> Resume
                      </Button>
                      {confirmAbandon === m.id ? (
                        <>
                          <Button size="sm" variant="destructive" onClick={() => { void abandonMock(m.id); setConfirmAbandon(null); }}>
                            Confirm discard
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmAbandon(null)}>
                            Keep
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" variant="ghost" onClick={() => setConfirmAbandon(m.id)}>
                          <Trash2 className="mr-2 h-4 w-4" aria-hidden /> Discard
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <section aria-label="Mock history">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              History
            </h2>
            {history.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                  <ClipboardList className="h-10 w-10 text-muted-foreground" aria-hidden />
                  <p className="max-w-sm text-sm text-muted-foreground">
                    No mocks yet. Take a full 180-question mock under real exam
                    conditions — it is the fastest way to find out where you stand.
                  </p>
                  <Button onClick={() => navigate('new')}>
                    <Plus className="mr-2 h-4 w-4" aria-hidden /> Start your first mock
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {history.map((m) => (
                  <MockHistoryCard key={m.id} mock={m} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function MockHistoryCard({ mock }: { mock: MockTest }) {
  const r = mock.result;
  const pct = r ? Math.round((r.score / Math.max(1, r.maxScore)) * 100) : 0;
  return (
    <Link
      to={mock.status === 'completed' ? `${mock.id}/result` : '#'}
      className={cn(
        'block rounded-xl border bg-card p-4 shadow-sm transition hover:shadow',
        'focus-visible:outline-2 focus-visible:outline-ring',
        mock.status !== 'completed' && 'pointer-events-none opacity-60',
      )}
      aria-label={`${mock.config.name}${r ? `, score ${r.score} of ${r.maxScore}` : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">{mock.config.name}</p>
        {mock.status === 'abandoned' && <Badge variant="outline">Abandoned</Badge>}
      </div>
      {r && (
        <div className="mt-2 flex items-end justify-between">
          <p className="text-2xl font-bold tabular-nums">
            {r.score}
            <span className="text-sm font-normal text-muted-foreground"> / {r.maxScore}</span>
          </p>
          <p className={cn('text-sm font-medium tabular-nums', pct >= 60 ? 'text-green-600 dark:text-green-400' : pct >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400')}>
            {pct}%
          </p>
        </div>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        {mock.config.questionIds.length} questions · {relativeTime(r?.submittedAt ?? mock.createdAt)}
      </p>
      {mock.status === 'in-progress' && (
        <p className="mt-2 inline-flex items-center text-xs text-muted-foreground">
          <RotateCcw className="mr-1 h-3 w-3" aria-hidden /> Resume from the list above
        </p>
      )}
    </Link>
  );
}
