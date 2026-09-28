import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePlanner } from '@/store/planner';
import { addDaysToKey, toLocalDateKey } from '@/lib/time';
import { AddTask } from './AddTask';
import { TaskRow } from './TaskRow';

export function DayView({ date, onDateChange }: { date: string; onDateChange: (d: string) => void }) {
  const tasks = usePlanner((s) => s.tasks);
  const dayTasks = tasks.filter((t) => t.date === date);
  const done = dayTasks.filter((t) => t.status === 'done').length;
  const today = toLocalDateKey();

  const pretty = new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => onDateChange(addDaysToKey(date, -1))}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <div className="text-center">
          <h2 className="text-lg font-semibold capitalize">{pretty}</h2>
          <p className="text-xs text-muted-foreground" role="status">
            {dayTasks.length === 0
              ? 'Nothing planned — add one small thing below.'
              : `${done} of ${dayTasks.length} done`}
            {date === today && ' · Today'}
          </p>
        </div>
        <Button variant="outline" size="icon" aria-label="Next day" onClick={() => onDateChange(addDaysToKey(date, 1))}>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-4">
          <AddTask date={date} />
          {dayTasks.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No tasks for this day yet. Keep it light — one or two is plenty.
            </p>
          ) : (
            <ul className="space-y-2">
              {dayTasks.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
