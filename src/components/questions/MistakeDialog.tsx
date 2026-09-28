import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TriangleAlert } from 'lucide-react';
import { usePractice } from '@/store/practice';
import { MISTAKE_CATEGORIES, type MistakeCategory } from '@/types/notes';

/** Tag a question as a mistake with a category and a "why I got it wrong" note. */
export default function MistakeDialog({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<MistakeCategory | ''>('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const tagMistake = usePractice((s) => s.tagMistake);

  async function save() {
    setSaving(true);
    try {
      await tagMistake(questionId, category || null, note.trim());
      setCategory('');
      setNote('');
      setOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="sm" aria-label="Tag this question as a mistake">
            <TriangleAlert className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Mistake</span>
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tag mistake</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="mk-cat">Why did you get it wrong?</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as MistakeCategory)}>
              <SelectTrigger id="mk-cat">
                <SelectValue placeholder="Pick a category (optional)" />
              </SelectTrigger>
              <SelectContent>
                {MISTAKE_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mk-note">Your reason</Label>
            <Textarea
              id="mk-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="e.g. Mixed up static and kinetic friction directions…"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save mistake tag'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
