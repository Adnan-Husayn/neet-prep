import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/db/database';
import DiagramCanvas, { type CanvasMark } from '@/components/diagrams/DiagramCanvas';
import { isHotspotHit, mcqOptions } from '@/lib/diagrams';
import { shuffled } from '@/lib/mockScoring';
import { cn } from '@/lib/utils';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import type { Diagram, DiagramLabel } from '@/types/content';

/**
 * Diagram practice (spec Section 15): labels hidden, identify each label by
 * tapping its spot (forgiving matching) or by MCQ.
 */
export default function DiagramPractice() {
  const { diagramId = '' } = useParams();
  const navigate = useNavigate();
  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [mode, setMode] = useState<'tap' | 'mcq'>('tap');

  useEffect(() => {
    void db.diagrams.get(diagramId).then((d) => {
      if (!d) navigate('/diagrams');
      else setDiagram(d);
    });
  }, [diagramId, navigate]);

  if (!diagram) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6" aria-hidden>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(`/diagrams/${diagram.id}`)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> {diagram.title}
      </Button>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Label practice</h1>
        <div className="flex gap-1 rounded-lg border p-1" role="group" aria-label="Practice format">
          {(['tap', 'mcq'] as const).map((m) => (
            <Button
              key={m}
              variant={mode === m ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
            >
              {m === 'tap' ? 'Tap the spot' : 'Multiple choice'}
            </Button>
          ))}
        </div>
      </div>

      {mode === 'tap' ? (
        <TapRound key="tap" diagram={diagram} />
      ) : (
        <McqRound key="mcq" diagram={diagram} />
      )}
    </div>
  );
}

function useRoundLabels(diagram: Diagram): DiagramLabel[] {
  return useMemo(() => shuffled(diagram.labels), [diagram]);
}

function RoundShell({ children, progress, total }: { children: React.ReactNode; progress: number; total: number }) {
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground tabular-nums" aria-live="polite">
        {progress} of {total}
      </p>
      {children}
    </div>
  );
}

function TapRound({ diagram }: { diagram: Diagram }) {
  const labels = useRoundLabels(diagram);
  const [pos, setPos] = useState(0);
  const [score, setScore] = useState(0);
  const [marks, setMarks] = useState<CanvasMark[]>([]);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);

  const target = labels[pos] ?? null;

  function tap(x: number, y: number) {
    if (!target || locked || done) return;
    const hit = isHotspotHit(target, x, y);
    setLocked(true);
    setMarks([{ x, y, kind: hit ? 'hit' : 'miss' }]);
    if (hit) setScore((s) => s + 1);
    window.setTimeout(() => {
      setMarks([]);
      setLocked(false);
      if (pos + 1 >= labels.length) setDone(true);
      else setPos((p) => p + 1);
    }, 900);
  }

  function restart() {
    setPos(0); setScore(0); setMarks([]); setLocked(false); setDone(false);
  }

  if (labels.length === 0) return <p className="text-sm text-muted-foreground">This diagram has no labels yet.</p>;

  if (done) {
    return (
      <DoneCard
        score={score}
        total={labels.length}
        onRestart={restart}
        backTo={`/diagrams/${diagram.id}`}
      />
    );
  }

  return (
    <RoundShell progress={pos + 1} total={labels.length}>
      <p className="mb-3 rounded-lg border bg-muted/50 px-4 py-3 text-center text-lg font-semibold" aria-live="polite">
        Tap: <span className="text-primary">{target?.text}</span>
      </p>
      <DiagramCanvas
        diagram={diagram}
        showLabels={false}
        interactive
        marks={marks}
        labelPrompt={`Tap where ${target?.text} is`}
        onCanvasClick={tap}
      />
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Tap mode needs a pointer — switch to Multiple choice for keyboard-only practice.
      </p>
    </RoundShell>
  );
}

function McqRound({ diagram }: { diagram: Diagram }) {
  const labels = useRoundLabels(diagram);
  const [pos, setPos] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const target = labels[pos] ?? null;
  const options = useMemo(
    () => (target ? mcqOptions(diagram, target.id) : []),
    [diagram, target],
  );

  function choose(text: string) {
    if (picked || !target || done) return;
    setPicked(text);
    if (text === target.text) setScore((s) => s + 1);
    window.setTimeout(() => {
      setPicked(null);
      if (pos + 1 >= labels.length) setDone(true);
      else setPos((p) => p + 1);
    }, 900);
  }

  function restart() {
    setPos(0); setScore(0); setPicked(null); setDone(false);
  }

  if (labels.length === 0) return <p className="text-sm text-muted-foreground">This diagram has no labels yet.</p>;

  if (done) {
    return (
      <DoneCard
        score={score}
        total={labels.length}
        onRestart={restart}
        backTo={`/diagrams/${diagram.id}`}
      />
    );
  }

  return (
    <RoundShell progress={pos + 1} total={labels.length}>
      <p className="mb-3 text-center text-sm text-muted-foreground">Which label belongs to the pulsing spot?</p>
      <DiagramCanvas diagram={diagram} showLabels={false} highlightedLabelId={target?.id} />
      <div className="mt-4 grid gap-2 sm:grid-cols-2" role="group" aria-label="Answer choices">
        {options.map((opt) => {
          const isCorrect = picked !== null && opt === target?.text;
          const isWrong = picked === opt && opt !== target?.text;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => choose(opt)}
              disabled={picked !== null}
              className={cn(
                'rounded-lg border px-4 py-3 text-left text-sm font-medium transition',
                'focus-visible:outline-2 focus-visible:outline-ring',
                picked === null && 'hover:border-muted-foreground/40',
                isCorrect && 'border-green-500 bg-green-500/10',
                isWrong && 'border-red-500 bg-red-500/10',
              )}
              aria-pressed={picked === opt}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </RoundShell>
  );
}

function DoneCard({ score, total, onRestart, backTo }: {
  score: number; total: number; onRestart: () => void; backTo: string;
}) {
  const navigate = useNavigate();
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" aria-hidden />
        <h2 className="text-xl font-bold">Round complete</h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {score} of {total} correct
          {score === total ? ' — flawless.' : score >= total / 2 ? ' — solid, keep going.' : ' — review the diagram and try again.'}
        </p>
        <div className="mt-2 flex gap-2">
          <Button variant="outline" onClick={onRestart}>
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden /> Try again
          </Button>
          <Button onClick={() => navigate(backTo)}>Back to diagram</Button>
        </div>
      </CardContent>
    </Card>
  );
}
