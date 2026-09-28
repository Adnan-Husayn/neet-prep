import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { db } from '@/db/database';
import SaveButton from '@/components/library/SaveButton';
import DiagramCanvas from '@/components/diagrams/DiagramCanvas';
import { cn } from '@/lib/utils';
import { ArrowLeft, Eye, EyeOff, MapPinPlus, Play, Trash2 } from 'lucide-react';
import type { Diagram, Question } from '@/types/content';

/**
 * Diagram viewer (spec Section 15): schematic or imported image with
 * toggleable labels, click-to-add hotspots, explanation, facts, and
 * linked questions.
 */
export default function DiagramViewer() {
  const { diagramId = '' } = useParams();
  const navigate = useNavigate();
  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [linked, setLinked] = useState<Question[]>([]);
  const [showLabels, setShowLabels] = useState(true);
  const [adding, setAdding] = useState(false);
  const [pendingPos, setPendingPos] = useState<{ x: number; y: number } | null>(null);
  const [labelText, setLabelText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const d = await db.diagrams.get(diagramId);
      if (cancelled) return;
      if (!d) {
        navigate('/diagrams');
        return;
      }
      setDiagram(d);
      if (d.linkedQuestionIds.length > 0) {
        setLinked(await db.questions.bulkGet(d.linkedQuestionIds).then((qs) => qs.filter((q): q is Question => !!q)));
      }
    })();
    return () => { cancelled = true; };
  }, [diagramId, navigate]);

  async function saveLabel() {
    if (!diagram || !pendingPos || !labelText.trim()) return;
    const updated: Diagram = {
      ...diagram,
      labels: [...diagram.labels, { id: crypto.randomUUID(), x: pendingPos.x, y: pendingPos.y, text: labelText.trim() }],
    };
    await db.diagrams.put(updated);
    setDiagram(updated);
    setPendingPos(null);
    setLabelText('');
    setAdding(false);
  }

  async function deleteDiagram() {
    if (!diagram) return;
    await db.diagrams.delete(diagram.id);
    navigate('/diagrams');
  }

  if (!diagram) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6" aria-hidden>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/diagrams')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> All diagrams
      </Button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{diagram.title}</h1>
          <div className="mt-2 flex gap-2">
            <Badge variant="secondary" className="capitalize">{diagram.category}</Badge>
            {diagram.isUserImport && <Badge variant="outline">Your import</Badge>}
            <Badge variant="outline">{diagram.labels.length} labels</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowLabels((v) => !v)} aria-pressed={showLabels}>
            {showLabels ? <EyeOff className="mr-2 h-4 w-4" aria-hidden /> : <Eye className="mr-2 h-4 w-4" aria-hidden />}
            {showLabels ? 'Hide labels' : 'Show labels'}
          </Button>
          <Button
            variant={adding ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setAdding((v) => !v)}
            aria-pressed={adding}
          >
            <MapPinPlus className="mr-2 h-4 w-4" aria-hidden />
            {adding ? 'Cancel adding' : 'Add label'}
          </Button>
          <Button size="sm" onClick={() => navigate('practice')} disabled={diagram.labels.length === 0}>
            <Play className="mr-2 h-4 w-4" aria-hidden /> Practice
          </Button>
          <SaveButton kind="diagram" refId={diagram.id} label={diagram.title} />
          {diagram.isUserImport && (
            confirmDelete ? (
              <>
                <Button variant="destructive" size="sm" onClick={() => void deleteDiagram()}>Confirm</Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Keep</Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} aria-label="Delete diagram">
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            )
          )}
        </div>
      </div>

      {adding && (
        <p className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm" role="status">
          Click anywhere on the diagram to place a new label.
        </p>
      )}

      <DiagramCanvas
        diagram={diagram}
        showLabels={showLabels}
        interactive={adding}
        labelPrompt="Add label: click where the label belongs"
        onCanvasClick={(x, y) => setPendingPos({ x, y })}
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Explanation</CardTitle></CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{diagram.explanation}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Key facts</CardTitle></CardHeader>
          <CardContent>
            {diagram.facts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No facts added yet.</p>
            ) : (
              <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                {diagram.facts.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {linked.length > 0 && (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle className="text-base">Linked questions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {linked.map((q, i) => (
              <button
                key={q.id}
                type="button"
                onClick={() => navigate(`/practice?chapter=${encodeURIComponent(q.chapter)}`)}
                className={cn(
                  'block w-full rounded-lg border px-3 py-2 text-left text-sm transition hover:border-muted-foreground/40',
                  'focus-visible:outline-2 focus-visible:outline-ring',
                )}
              >
                <span className="font-medium">{i + 1}. </span>
                <span className="line-clamp-2">{q.question}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={pendingPos !== null} onOpenChange={(o) => { if (!o) setPendingPos(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Label text</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="hotspot-text">What does this spot show?</Label>
            <Input
              id="hotspot-text"
              value={labelText}
              onChange={(e) => setLabelText(e.target.value)}
              placeholder="e.g. Mitochondrion"
              onKeyDown={(e) => { if (e.key === 'Enter') void saveLabel(); }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingPos(null)}>Cancel</Button>
            <Button onClick={() => void saveLabel()} disabled={!labelText.trim()}>Add label</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
