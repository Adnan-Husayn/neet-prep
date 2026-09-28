/**
 * Focus timer page (spec Section 24): 25/5, 50/10, 90/15 and custom
 * presets, optional subject/chapter tagging, timestamp-based countdown that
 * survives refresh and backgrounding, completion/partial session logging,
 * optional sound and browser notification.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, SkipForward, Square, Timer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { FOCUS_PRESETS, useFocusTimer, type FocusPresetId } from '@/store/focusTimer';
import { SYLLABUS } from '@/data/syllabus';
import { SUBJECT_LABELS, type Subject } from '@/types/content';
import { db } from '@/db/database';
import type { StudySession } from '@/types/activity';
import { cn } from '@/lib/utils';

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const SUBJECTS = Object.keys(SUBJECT_LABELS) as Subject[];

export default function FocusPage() {
  const phase = useFocusTimer((s) => s.phase);
  const remainingSec = useFocusTimer((s) => s.remainingSec);
  const durationSec = useFocusTimer((s) => s.durationSec);
  const preset = useFocusTimer((s) => s.preset);
  const customFocusMin = useFocusTimer((s) => s.customFocusMin);
  const customBreakMin = useFocusTimer((s) => s.customBreakMin);
  const subject = useFocusTimer((s) => s.subject);
  const chapter = useFocusTimer((s) => s.chapter);
  const soundEnabled = useFocusTimer((s) => s.soundEnabled);
  const notificationEnabled = useFocusTimer((s) => s.notificationEnabled);
  const justCompleted = useFocusTimer((s) => s.justCompleted);
  const setPreset = useFocusTimer((s) => s.setPreset);
  const setCustom = useFocusTimer((s) => s.setCustom);
  const setTag = useFocusTimer((s) => s.setTag);
  const setSoundEnabled = useFocusTimer((s) => s.setSoundEnabled);
  const setNotificationEnabled = useFocusTimer((s) => s.setNotificationEnabled);
  const start = useFocusTimer((s) => s.start);
  const tick = useFocusTimer((s) => s.tick);
  const stopEarly = useFocusTimer((s) => s.stopEarly);
  const skipBreak = useFocusTimer((s) => s.skipBreak);
  const dismissCompleted = useFocusTimer((s) => s.dismissCompleted);

  const [confirmStop, setConfirmStop] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [recent, setRecent] = useState<StudySession[]>([]);

  useEffect(() => {
    const id = setInterval(tick, 500);
    tick();
    return () => clearInterval(id);
  }, [tick]);

  useEffect(() => {
    let alive = true;
    db.studySessions
      .orderBy('startedAt')
      .reverse()
      .limit(5)
      .toArray()
      .then((rows) => {
        if (alive) setRecent(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [phase]);

  const chapters = useMemo(() => {
    const list: Array<{ name: string; subject: Subject }> = [];
    for (const s of SYLLABUS)
      for (const u of s.units) for (const c of u.chapters) list.push({ name: c.name, subject: s.subject });
    return subject ? list.filter((c) => c.subject === subject) : list;
  }, [subject]);

  const running = phase !== 'idle';
  const progress = durationSec > 0 ? Math.min(100, ((durationSec - remainingSec) / durationSec) * 100) : 0;

  const handleStop = async () => {
    setStopping(true);
    await stopEarly();
    setStopping(false);
    setConfirmStop(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pb-10 pt-4 sm:px-6">
      <div className="flex items-center gap-2">
        <Timer className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-2xl font-bold tracking-tight">Focus timer</h1>
      </div>

      {justCompleted && (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground" role="status">
          {justCompleted === 'focus'
            ? 'Focus block complete — logged to your study time. Enjoy the break.'
            : 'Break over. Ready when you are — no rush.'}
          <button
            type="button"
            className="ml-2 underline underline-offset-2"
            onClick={dismissCompleted}
          >
            Dismiss
          </button>
        </p>
      )}

      <Card>
        <CardContent className="pt-6 text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground" aria-live="polite">
            {phase === 'idle' ? 'Ready' : phase === 'focus' ? 'Focusing' : 'On break'}
            {phase === 'focus' && (subject || chapter) && (
              <span className="normal-case tracking-normal">
                {' · '}
                {subject ? SUBJECT_LABELS[subject] : ''}
                {subject && chapter ? ' · ' : ''}
                {chapter ?? ''}
              </span>
            )}
          </p>
          <p
            className="mt-2 font-bold tabular-nums tracking-tight text-7xl sm:text-8xl"
            aria-label={`${fmt(remainingSec)} remaining`}
          >
            {fmt(remainingSec)}
          </p>
          <Progress value={progress} className="mt-6" aria-label="Timer progress" />

          <div className="mt-6 flex items-center justify-center gap-3">
            {!running ? (
              <Button size="lg" onClick={start} className="px-8">
                <Play className="mr-2 h-5 w-5" aria-hidden="true" />
                Start focus
              </Button>
            ) : phase === 'focus' ? (
              <>
                <Button size="lg" variant="destructive" onClick={() => setConfirmStop(true)}>
                  <Square className="mr-2 h-5 w-5" aria-hidden="true" />
                  Stop
                </Button>
              </>
            ) : (
              <Button size="lg" variant="secondary" onClick={skipBreak}>
                <SkipForward className="mr-2 h-5 w-5" aria-hidden="true" />
                Skip break
              </Button>
            )}
          </div>
          {phase === 'focus' && (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              You can leave this page — the timer keeps running.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Session setup</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Preset</Label>
            <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Timer preset">
              {FOCUS_PRESETS.map((p) => (
                <Button
                  key={p.id}
                  variant={preset === p.id ? 'secondary' : 'outline'}
                  size="sm"
                  disabled={running}
                  onClick={() => setPreset(p.id as FocusPresetId)}
                  aria-pressed={preset === p.id}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          {preset === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="custom-focus">Focus minutes</Label>
                <Input
                  id="custom-focus"
                  type="number"
                  min={1}
                  max={180}
                  value={customFocusMin}
                  disabled={running}
                  onChange={(e) => setCustom(Number(e.target.value), customBreakMin)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="custom-break">Break minutes</Label>
                <Input
                  id="custom-break"
                  type="number"
                  min={1}
                  max={60}
                  value={customBreakMin}
                  disabled={running}
                  onChange={(e) => setCustom(customFocusMin, Number(e.target.value))}
                  className="mt-1"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="focus-subject">Subject (optional)</Label>
              <select
                id="focus-subject"
                value={subject ?? ''}
                disabled={running}
                onChange={(e) => {
                  const next = (e.target.value || undefined) as Subject | undefined;
                  setTag(next, next === subject ? chapter : undefined);
                }}
                className={cn(
                  'mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
                  'focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
                )}
              >
                <option value="">Any subject</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {SUBJECT_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="focus-chapter">Chapter (optional)</Label>
              <select
                id="focus-chapter"
                value={chapter ?? ''}
                disabled={running}
                onChange={(e) => setTag(subject, e.target.value || undefined)}
                className={cn(
                  'mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
                  'focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
                )}
              >
                <option value="">Any chapter</option>
                {chapters.map((c) => (
                  <option key={`${c.subject}-${c.name}`} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="focus-sound">Completion sound</Label>
              <Switch id="focus-sound" checked={soundEnabled} onCheckedChange={setSoundEnabled} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="focus-notify">Browser notification</Label>
                <p className="text-xs text-muted-foreground">Alerts you even on another tab.</p>
              </div>
              <Switch
                id="focus-notify"
                checked={notificationEnabled}
                onCheckedChange={(on) => void setNotificationEnabled(on)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {recent.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recent sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {new Date(s.startedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                    {s.subject ? ` · ${SUBJECT_LABELS[s.subject]}` : ''}
                    {s.chapter ? ` · ${s.chapter}` : ''}
                  </span>
                  <span className="font-semibold tabular-nums">{Math.round(s.durationSec / 60)} min</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Dialog open={confirmStop} onOpenChange={setConfirmStop}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop this focus block?</DialogTitle>
            <DialogDescription>
              Your partial time ({fmt(Math.max(0, (durationSec || 0) - remainingSec))} so far) will be
              logged to your study time. Take the win — partial focus still counts.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmStop(false)} disabled={stopping}>
              Keep going
            </Button>
            <Button variant="destructive" onClick={handleStop} disabled={stopping}>
              {stopping ? 'Stopping…' : 'Stop and log partial time'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
