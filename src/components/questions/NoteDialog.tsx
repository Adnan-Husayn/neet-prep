import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { NotebookPen } from 'lucide-react';
import { usePractice } from '@/store/practice';

/** Persist a note linked to a question. */
export default function NoteDialog({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const saveNote = usePractice((s) => s.saveNote);

  async function save() {
    if (!title.trim() && !body.trim()) return;
    setSaving(true);
    try {
      await saveNote(questionId, title.trim() || 'Untitled note', body.trim());
      setTitle('');
      setBody('');
      setOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="sm" aria-label="Add a note for this question">
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Note</span>
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add note</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="note-title">Title</Label>
            <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Friction on an incline — sign conventions" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-body">Note</Label>
            <Textarea id="note-body" value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="Write it in your own words…" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving || (!title.trim() && !body.trim())}>
              {saving ? 'Saving…' : 'Save note'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
