import { useState } from 'react';
import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { daysUntilDeadline } from '@/lib/goals';
import { usePlanner, type GoalWithProgress } from '@/store/planner';
import { SUBJECT_LABELS, type Subject } from '@/types/content';
import type { GoalMetric } from '@/types/planner';
import { cn } from '@/lib/utils';

const METRIC_LABEL: Record<GoalMetric, string> = {
  questions: 'Questions solved',
  studyMin: 'Study minutes',
  pyqs: 'PYQs completed',
  mocks: 'Mock tests',
  revisions: 'Revision sessions',
  flashcards: 'Flashcards reviewed',
};

const SUBJECTS = Object.keys(SUBJECT_LABELS) as Subject[];

function GoalCard({ goal }: { goal: GoalWithProgress }) {
  const toggleGoalDone = usePlanner((s) => s.toggleGoalDone);
  const deleteGoal = usePlanner((s) => s.deleteGoal);
  const bumpManualGoal = usePlanner((s) => s.bumpManualGoal);

  const days = daysUntilDeadline(goal);
  const deadlineText =
    days === null
      ? null
      : days < 0
        ? `Overdue by ${-days}d`
        : days === 0
          ? 'Due today'
          : `${days}d left`;

  return (
    <Card className={cn(goal.done && 'opacity-70')}>
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={cn('font-medium', goal.done && 'line-through')}>{goal.title}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              {goal.kind === 'measurable' && goal.metric && <span>{METRIC_LABEL[goal.metric]}</span>}
              {goal.kind === 'manual' && <span>Manual</span>}
              {goal.subject && <span>{SUBJECT_LABELS[goal.subject as Subject] ?? goal.subject}</span>}
              {deadlineText && (
                <span className={cn(days !== null && days < 0 && 'font-semibold text-rose-600 dark:text-rose-400')}>
                  {deadlineText}
                </span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {goal.kind === 'manual' && !goal.done && (
              <>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Decrease "${goal.title}"`} onClick={() => void bumpManualGoal(goal.id, -1)}>
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Increase "${goal.title}"`} onClick={() => void bumpManualGoal(goal.id, 1)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={goal.done ? `Reopen "${goal.title}"` : `Mark "${goal.title}" done`} onClick={() => void toggleGoalDone(goal.id)}>
              <Check className={cn('h-4 w-4', goal.done && 'text-green-600 dark:text-green-400')} aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              aria-label={`Delete "${goal.title}"`}
              onClick={() => {
                if (window.confirm(`Delete "${goal.title}"?`)) void deleteGoal(goal.id);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span className="tabular-nums">
              {goal.current} / {goal.target}
            </span>
            <span className="tabular-nums">{Math.round(goal.progress * 100)}%</span>
          </div>
          <Progress value={goal.progress * 100} aria-label={`"${goal.title}" progress`} />
        </div>

        {goal.done && <Badge variant="secondary">Done</Badge>}
      </CardContent>
    </Card>
  );
}

export function GoalsView() {
  const goals = usePlanner((s) => s.goals);
  const addGoal = usePlanner((s) => s.addGoal);

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'measurable' | 'manual'>('measurable');
  const [metric, setMetric] = useState<GoalMetric>('questions');
  const [subject, setSubject] = useState<string>('');
  const [target, setTarget] = useState('50');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    await addGoal({
      title: title.trim(),
      kind,
      metric: kind === 'measurable' ? metric : undefined,
      subject: subject || undefined,
      target: Math.max(1, Math.round(Number(target) || 1)),
      deadline: deadline || undefined,
    });
    setTitle('');
    setTarget('50');
    setDeadline('');
    setSaving(false);
  };

  const active = goals.filter((g) => !g.done);
  const done = goals.filter((g) => g.done);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">New goal</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <div className="sm:col-span-2">
              <Label htmlFor="goal-title">Title</Label>
              <Input
                id="goal-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 500 physics questions"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="goal-kind">Type</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as 'measurable' | 'manual')}>
                <SelectTrigger id="goal-kind" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="measurable">Measurable — auto-tracked</SelectItem>
                  <SelectItem value="manual">Manual — tap to count</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {kind === 'measurable' ? (
              <div>
                <Label htmlFor="goal-metric">Metric</Label>
                <Select value={metric} onValueChange={(v) => setMetric(v as GoalMetric)}>
                  <SelectTrigger id="goal-metric" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(METRIC_LABEL) as GoalMetric[]).map((m) => (
                      <SelectItem key={m} value={m}>
                        {METRIC_LABEL[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground self-end pb-2">
                Counts from the day you create it — never invented.
              </div>
            )}
            <div>
              <Label htmlFor="goal-subject">Subject (optional)</Label>
              <Select value={subject || 'any'} onValueChange={(v) => setSubject(!v || v === 'any' ? '' : v)}>
                <SelectTrigger id="goal-subject" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">All subjects</SelectItem>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SUBJECT_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="goal-target">Target</Label>
              <Input
                id="goal-target"
                type="number"
                min={1}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="goal-deadline">Deadline (optional)</Label>
              <Input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={!title.trim() || saving}>
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                {saving ? 'Adding…' : 'Add goal'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Active</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active goals. Set one above — small targets stick.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((g) => (
              <GoalCard key={g.id} goal={g} />
            ))}
          </div>
        )}
      </div>

      {done.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Done</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {done.map((g) => (
              <GoalCard key={g.id} goal={g} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
