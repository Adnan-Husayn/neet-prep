import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePlanner } from '@/store/planner';
import type { TaskPriority } from '@/types/planner';

/** Inline "add a task" row. `date` is the local YYYY-MM-DD the task belongs to. */
export function AddTask({ date, compact = false }: { date: string; compact?: boolean }) {
  const addTask = usePlanner((s) => s.addTask);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    await addTask({ title: trimmed, date, priority });
    setTitle('');
    setSaving(false);
  };

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={compact ? 'Add a task…' : `Add a task for ${date}…`}
        aria-label="New task title"
        className="flex-1"
      />
      {!compact && (
        <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
          <SelectTrigger className="w-28" aria-label="Priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      )}
      <Button type="submit" size={compact ? 'icon' : 'default'} disabled={!title.trim() || saving} aria-label="Add task">
        <Plus className="h-4 w-4" aria-hidden="true" />
        {!compact && <span className="ml-1">Add</span>}
      </Button>
    </form>
  );
}
