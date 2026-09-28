import { ArrowRight, Check, ExternalLink, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { taskLinkHref } from '@/components/dashboard/taskLinks';
import { usePlanner } from '@/store/planner';
import { SUBJECT_LABELS } from '@/types/content';
import type { PlannerTask, TaskPriority } from '@/types/planner';
import { cn } from '@/lib/utils';

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  high: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  low: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
};

export function TaskRow({ task, showDate = false, compact = false }: { task: PlannerTask; showDate?: boolean; compact?: boolean }) {
  const navigate = useNavigate();
  const toggleTask = usePlanner((s) => s.toggleTask);
  const carryTask = usePlanner((s) => s.carryTask);
  const deleteTask = usePlanner((s) => s.deleteTask);
  const done = task.status === 'done';

  if (compact) {
    return (
      <li className={cn('flex items-start gap-1.5 text-xs', done && 'opacity-60')}>
        <Checkbox
          checked={done}
          onCheckedChange={() => void toggleTask(task.id)}
          aria-label={`Mark "${task.title}" ${done ? 'not done' : 'done'}`}
          className="mt-0.5 h-3.5 w-3.5"
        />
        <span className={cn('leading-tight', done && 'line-through')}>{task.title}</span>
      </li>
    );
  }

  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5',
        done && 'opacity-60',
      )}
    >
      <Checkbox
        checked={done}
        onCheckedChange={() => void toggleTask(task.id)}
        aria-label={`Mark "${task.title}" ${done ? 'not done' : 'done'}`}
      />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', done && 'line-through')}>{task.title}</p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {task.subject && <span>{SUBJECT_LABELS[task.subject as keyof typeof SUBJECT_LABELS] ?? task.subject}</span>}
          {task.chapter && <span className="truncate">{task.chapter}</span>}
          {task.durationMin && <span>{task.durationMin} min</span>}
          {showDate && <span>{task.date}</span>}
          {task.source === 'recommendation' && <span>Suggested</span>}
        </p>
      </div>
      <Badge className={cn('hidden capitalize sm:inline-flex', PRIORITY_STYLE[task.priority])}>
        {task.priority}
      </Badge>
      {!done && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Carry over to tomorrow"
          aria-label={`Carry "${task.title}" over to tomorrow`}
          onClick={() => void carryTask(task.id)}
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
      {task.link && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label={`Open "${task.title}"`}
          onClick={() => navigate(taskLinkHref(task.link!))}
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-destructive"
        aria-label={`Delete "${task.title}"`}
        onClick={() => {
          if (window.confirm(`Delete "${task.title}"?`)) void deleteTask(task.id);
        }}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </Button>
      {done && <Check className="h-4 w-4 text-green-600 dark:text-green-400" aria-hidden="true" />}
    </li>
  );
}
