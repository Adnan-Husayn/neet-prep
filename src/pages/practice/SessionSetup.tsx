import { useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePractice } from '@/store/practice';
import { SYLLABUS } from '@/data/syllabus';
import type { Difficulty, Subject } from '@/types/content';

/** Custom session configuration: subject/chapter/difficulty/count/feedback/timer. */
export default function SessionSetup({ initialChapter }: { initialChapter?: string }) {
  const startCustom = usePractice((s) => s.startCustom);
  const emptyReason = usePractice((s) => s.emptyReason);
  const [subject, setSubject] = useState<Subject | ''>('');
  const [chapter, setChapter] = useState(initialChapter ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');
  const [count, setCount] = useState(20);
  const [immediateFeedback, setImmediateFeedback] = useState(true);
  const [timed, setTimed] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const [starting, setStarting] = useState(false);

  const chapters = useMemo(() => {
    const list: Array<{ id: string; name: string; subject: Subject }> = [];
    for (const s of SYLLABUS)
      for (const u of s.units) for (const c of u.chapters) list.push({ id: c.id, name: c.name, subject: s.subject });
    return subject ? list.filter((c) => c.subject === subject) : list;
  }, [subject]);

  useEffect(() => {
    if (initialChapter) {
      const found = chapters.find((c) => c.name === initialChapter);
      if (found) {
        setChapter(found.name);
        setSubject(found.subject);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialChapter]);

  async function start() {
    setStarting(true);
    try {
      await startCustom({
        subject: subject || undefined,
        chapter: chapter || undefined,
        difficulty: difficulty || undefined,
        count,
        immediateFeedback,
        perQuestionSec: timed ? seconds : null,
      });
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6">
      <Card>
        <CardHeader>
          <CardTitle>Custom session</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cs-subject">Subject</Label>
              <Select value={subject || '__any'} onValueChange={(v) => { setSubject(v === '__any' ? '' : (v as Subject)); setChapter(''); }}>
                <SelectTrigger id="cs-subject"><SelectValue placeholder="Any subject" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__any">Any subject</SelectItem>
                  <SelectItem value="physics">Physics</SelectItem>
                  <SelectItem value="chemistry">Chemistry</SelectItem>
                  <SelectItem value="botany">Botany</SelectItem>
                  <SelectItem value="zoology">Zoology</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-chapter">Chapter</Label>
              <Select value={chapter || '__any'} onValueChange={(v) => setChapter(!v || v === '__any' ? '' : v)}>
                <SelectTrigger id="cs-chapter"><SelectValue placeholder="Any chapter" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__any">Any chapter</SelectItem>
                  {chapters.map((c) => (
                    <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-difficulty">Difficulty</Label>
              <Select value={difficulty || '__any'} onValueChange={(v) => setDifficulty(v === '__any' ? '' : (v as Difficulty))}>
                <SelectTrigger id="cs-difficulty"><SelectValue placeholder="Any difficulty" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__any">Any difficulty</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-count">Questions (1–100)</Label>
              <Input id="cs-count" type="number" min={1} max={100} value={count}
                onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value) || 1)))} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border p-3">
            <div>
              <p className="text-sm font-medium">Immediate feedback</p>
              <p className="text-xs text-muted-foreground">See the answer and explanation after each question.</p>
            </div>
            <Switch checked={immediateFeedback} onCheckedChange={setImmediateFeedback} aria-label="Immediate feedback" />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <div>
              <p className="text-sm font-medium">Per-question timer</p>
              <p className="text-xs text-muted-foreground">Auto-submits when time runs out.</p>
            </div>
            <div className="flex items-center gap-2">
              {timed && (
                <Input type="number" min={10} max={600} value={seconds} aria-label="Seconds per question"
                  onChange={(e) => setSeconds(Math.min(600, Math.max(10, Number(e.target.value) || 60)))}
                  className="w-20" />
              )}
              <Switch checked={timed} onCheckedChange={setTimed} aria-label="Per-question timer" />
            </div>
          </div>

          {emptyReason && (
            <p className="rounded-xl border border-amber-500/40 bg-amber-50 p-3 text-sm dark:bg-amber-950/30" role="alert">
              {emptyReason}
            </p>
          )}

          <Button onClick={() => void start()} disabled={starting} className="w-full">
            <Play className="h-4 w-4" aria-hidden="true" />
            {starting ? 'Starting…' : 'Start session'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
