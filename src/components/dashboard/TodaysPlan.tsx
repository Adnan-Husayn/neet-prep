import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUp, ArrowDown, CalendarClock, Check, ChevronDown, ExternalLink, ListTodo, Pencil, Plus, RefreshCw, Sparkles, Trash2, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useDashboard } from '@/store/dashboard';
import type { Recommendation } from '@/lib/recommendations';
import type { PlannerTask, TaskPriority } from '@/types/planner';
import { CHAPTERS } from '@/data/syllabus';
import { taskLinkHref } from './taskLinks';
import { cn } from '@/lib/utils';

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  high: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  low: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
};

const SUBJECTS = ['physics', 'chemistry', 'botany', 'zoology'] as const;

function PriorityBadge({ p }: { p: TaskPriority }) {
  return <Badge className={cn('capitalize', PRIORITY_STYLE[p])}>{p}</Badge>;
}

interface TaskForm {
  title: string;
  subject: string;
  chapter: string;
  durationMin: string;
  priority: TaskPriority;
}

const EMPTY_FORM: TaskForm = { title: '', subject: '', chapter: '', durationMin: '', priority: 'medium' };

function TaskDialog({
  open,
  onOpenChange,
  initial,
  onSave,
  heading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: TaskForm;
  onSave: (f: TaskForm) => void;
  heading: string;
}) {
  const [form, setForm] = useState<TaskForm>(initial);
  // Reset when reopened with different initial values.
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setForm(initial);
  }
  const chapters = CHAPTERS.filter((c) => !form.subject || c.subject === form.subject);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Task</Label>
            <Input
              id="task-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. 45 questions — Laws of Motion"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={form.subject || 'none'} onValueChange={(v) => setForm({ ...form, subject: !v || v === 'none' ? '' : v, chapter: '' })}>
                <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Any</SelectItem>
                  {SUBJECTS.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Chapter</Label>
              <Select value={form.chapter || 'none'} onValueChange={(v) => setForm({ ...form, chapter: !v || v === 'none' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Any</SelectItem>
                  {chapters.map((c) => <SelectItem key={c.chapterId} value={c.chapterName}>{c.chapterName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-duration">Minutes</Label>
              <Input
                id="task-duration"
                inputMode="numeric"
                value={form.durationMin}
                onChange={(e) => setForm({ ...form, durationMin: e.target.value.replace(/[^0-9]/g, '') })}
                placeholder="40"
              />
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: (v ?? 'medium') as TaskPriority })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!form.title.trim()}
            onClick={() => {
              onSave(form);
              onOpenChange(false);
            }}
          >
            Save task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TaskRow({
  task,
  isFirst,
  isLast,
  onToggle,
  onMove,
  onEdit,
  onRemove,
  dragHandlers,
}: {
  task: PlannerTask;
  isFirst: boolean;
  isLast: boolean;
  onToggle: () => void;
  onMove: (dir: -1 | 1) => void;
  onEdit: () => void;
  onRemove: () => void;
  dragHandlers: {
    draggable: boolean;
    onDragStart: (e: React.DragEvent) => void;
    onDragOver: (e: React.DragEvent) => void;
    onDrop: (e: React.DragEvent) => void;
  };
}) {
  const navigate = useNavigate();
  const done = task.status === 'done';

  return (
    <li
      className={cn(
        'group flex items-start gap-2 rounded-lg border border-border p-3',
        done && 'opacity-60',
      )}
      {...dragHandlers}
    >
      <Checkbox
        checked={done}
        onCheckedChange={onToggle}
        aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        className="mt-0.5"
      />
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-medium', done && 'line-through')}>{task.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {task.subject && <span className="capitalize">{task.subject}</span>}
          {task.chapter && <span className="truncate">{task.chapter}</span>}
          {task.durationMin ? <span>{task.durationMin} min</span> : null}
          <PriorityBadge p={task.priority} />
          {task.source === 'recommendation' && (
            <span className="inline-flex items-center gap-0.5">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> suggested
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {task.link && (
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(taskLinkHref(task.link!))} aria-label={`Open "${task.title}"`}>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isFirst} onClick={() => onMove(-1)} aria-label={`Move "${task.title}" up`}>
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isLast} onClick={() => onMove(1)} aria-label={`Move "${task.title}" down`}>
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit} aria-label={`Edit "${task.title}"`}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={onRemove} aria-label={`Remove "${task.title}"`}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

/**
 * Today's Plan — generated from the recommendation engine, fully editable
 * (spec Section 5): add / remove / reorder (drag + keyboard), complete,
 * duration / subject / chapter / priority, deep links, one-click carry-over.
 */
export default function TodaysPlan({ recommendations }: { recommendations: Recommendation[] }) {
  const tasks = useDashboard((s) => s.tasks);
  const addTask = useDashboard((s) => s.addTask);
  const updateTask = useDashboard((s) => s.updateTask);
  const removeTask = useDashboard((s) => s.removeTask);
  const moveTask = useDashboard((s) => s.moveTask);
  const toggleTask = useDashboard((s) => s.toggleTask);
  const carryOver = useDashboard((s) => s.carryOver);
  const regeneratePlan = useDashboard((s) => s.regeneratePlan);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<PlannerTask | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [carriedMsg, setCarriedMsg] = useState<string | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(tasks.length === 0);

  const doneCount = tasks.filter((t) => t.status === 'done').length;

  const toForm = (t: PlannerTask): TaskForm => ({
    title: t.title,
    subject: t.subject ?? '',
    chapter: t.chapter ?? '',
    durationMin: t.durationMin ? String(t.durationMin) : '',
    priority: t.priority,
  });

  const handleCarryOver = async () => {
    const n = await carryOver();
    setCarriedMsg(n > 0 ? `Moved ${n} unfinished task${n === 1 ? '' : 's'} to today.` : 'Nothing to carry over — nice and clear.');
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const ordered = [...tasks].sort((a, b) => a.order - b.order);
    const from = ordered.findIndex((t) => t.id === dragId);
    const to = ordered.findIndex((t) => t.id === targetId);
    if (from < 0 || to < 0) return;
    // Bubble the dragged task toward the target with repeated swaps.
    const step = from < to ? 1 : -1;
    let i = from;
    const chain: Array<Promise<void>> = [];
    while (i !== to) {
      const id = ordered[i]!.id;
      chain.push(moveTask(id, step));
      i += step;
    }
    void Promise.all(chain);
    setDragId(null);
  };

  // Recommendations not already covered by today's plan → "Suggested for you".
  const covered = new Set(tasks.map((t) => t.title));
  const suggestions = recommendations.filter((r) => !covered.has(r.title)).slice(0, 4);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <ListTodo className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          Today's Plan
          {tasks.length > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              {doneCount}/{tasks.length} done
            </span>
          )}
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleCarryOver} title="Move yesterday's unfinished tasks to today">
            <CalendarClock className="mr-1 h-4 w-4" aria-hidden="true" />
            Carry over
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void regeneratePlan()} title="Replace suggested tasks with fresh recommendations">
            <RefreshCw className="mr-1 h-4 w-4" aria-hidden="true" />
            Regenerate
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {carriedMsg && (
          <p className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground" role="status">
            {carriedMsg}
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCarriedMsg(null)} aria-label="Dismiss">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </p>
        )}

        {tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium">Nothing planned yet today</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
              Your plan builds itself from your weak areas and due revisions — or add your own
              tasks with the button above.
            </p>
          </div>
        ) : (
          <ul className="space-y-2" aria-label="Today's tasks">
            {tasks.map((t, i) => (
              <TaskRow
                key={t.id}
                task={t}
                isFirst={i === 0}
                isLast={i === tasks.length - 1}
                onToggle={() => void toggleTask(t.id)}
                onMove={(dir) => void moveTask(t.id, dir)}
                onEdit={() => setEditing(t)}
                onRemove={() => void removeTask(t.id)}
                dragHandlers={{
                  draggable: true,
                  onDragStart: (e) => {
                    setDragId(t.id);
                    e.dataTransfer.effectAllowed = 'move';
                  },
                  onDragOver: (e) => e.preventDefault(),
                  onDrop: (e) => {
                    e.preventDefault();
                    handleDrop(t.id);
                  },
                }}
              />
            ))}
          </ul>
        )}

        {suggestions.length > 0 && (
          <div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between"
              onClick={() => setSuggestionsOpen((v) => !v)}
              aria-expanded={suggestionsOpen}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Suggested for you ({suggestions.length})
              </span>
              <ChevronDown className={cn('h-4 w-4 transition-transform', suggestionsOpen && 'rotate-180')} aria-hidden="true" />
            </Button>
            {suggestionsOpen && (
              <div className="space-y-2 pt-2">
                {suggestions.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{r.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.reason}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() =>
                        void addTask({
                          title: r.title,
                          subject: r.subject,
                          chapter: r.chapter,
                          durationMin: r.suggestedMinutes,
                          priority: r.priority,
                          link: r.link,
                        })
                      }
                    >
                      <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <TaskDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          initial={EMPTY_FORM}
          heading="Add a task"
          onSave={(f) =>
            void addTask({
              title: f.title,
              subject: f.subject || undefined,
              chapter: f.chapter || undefined,
              durationMin: f.durationMin ? parseInt(f.durationMin, 10) : undefined,
              priority: f.priority,
            })
          }
        />
        <TaskDialog
          open={editing !== null}
          onOpenChange={(v) => !v && setEditing(null)}
          initial={editing ? toForm(editing) : EMPTY_FORM}
          heading="Edit task"
          onSave={(f) => {
            if (!editing) return;
            void updateTask(editing.id, {
              title: f.title.trim(),
              subject: f.subject || undefined,
              chapter: f.chapter || undefined,
              durationMin: f.durationMin ? parseInt(f.durationMin, 10) : undefined,
              priority: f.priority,
            });
            setEditing(null);
          }}
        />
      </CardContent>
    </Card>
  );
}
