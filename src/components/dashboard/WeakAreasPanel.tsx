import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { WeakTopic } from '@/lib/weakTopics';

/** Weak Areas panel: top weak topics with action buttons (spec Sections 4, 19). */
export default function WeakAreasPanel({ topics }: { topics: WeakTopic[] }) {
  const navigate = useNavigate();

  if (topics.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            Weak areas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No weak topics yet. Attempt at least 10 questions in a topic and this panel will
            spotlight where to focus — no guesswork.
          </p>
        </CardContent>
      </Card>
    );
  }

  const actions = (t: WeakTopic) =>
    [
      { label: 'Practice', href: `/practice?chapter=${encodeURIComponent(t.chapter)}&mode=weak` },
      { label: 'Revise', href: `/revision?chapter=${encodeURIComponent(t.chapter)}` },
      { label: 'PYQs', href: `/pyq?chapter=${encodeURIComponent(t.chapter)}` },
      { label: 'Flashcards', href: `/flashcards?chapter=${encodeURIComponent(t.chapter)}` },
    ] as const;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden="true" />
          Weak areas
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {topics.map((t) => (
          <div key={`${t.subject}-${t.chapter}-${t.topic}`} className="rounded-lg border border-border p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{t.topic}</p>
                <p className="text-xs text-muted-foreground">
                  {t.chapter} · {Math.round(t.weightedAccuracy * 100)}% over {t.attempts} attempts
                </p>
              </div>
              <Badge variant="secondary" className="shrink-0">
                {Math.round(t.weightedAccuracy * 100)}%
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {actions(t).map((a) => (
                <Button key={a.label} variant="outline" size="sm" className="h-7 text-xs" onClick={() => navigate(a.href)}>
                  {a.label}
                  <ArrowRight className="ml-1 h-3 w-3" aria-hidden="true" />
                </Button>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
