import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { DEFAULT_ANKI_OPTIONS, resolveOptions } from '@/lib/ankiSched';
import {
  AnkiOptionsFields, DEFAULT_DRAFT, draftFrom, readDraft, type OptionsDraft,
} from '@/components/flashcards/AnkiOptionsFields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Anki-style options for flashcards. Defaults match Anki's. A deck can override them on its own page. */
export function FlashcardSchedulingSettings() {
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const [draft, setDraft] = useState<OptionsDraft>(DEFAULT_DRAFT);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(draftFrom(resolveOptions(settings?.ankiOptions)));
  }, [settings?.ankiOptions]);

  async function save() {
    const r = readDraft(draft);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    await update({ ankiOptions: r.options });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Flashcard scheduling</CardTitle>
        <CardDescription>
          Flashcards follow Anki’s scheduler. New cards go through short learning steps, then grow
          by their ease each time you remember them. These are Anki’s default options; a deck can have its own on its page.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AnkiOptionsFields draft={draft} onChange={setDraft} />
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        <div className="mt-4 flex items-center gap-3">
          <Button onClick={() => void save()}>
            <Save className="size-4" aria-hidden /> Save scheduling
          </Button>
          <Button variant="outline" onClick={() => { setDraft(draftFrom(DEFAULT_ANKI_OPTIONS)); setError(null); }}>
            <RotateCcw className="size-4" aria-hidden /> Anki defaults
          </Button>
          {saved && <p role="status" className="text-sm font-medium text-[var(--success)]">Saved.</p>}
        </div>
      </CardContent>
    </Card>
  );
}
