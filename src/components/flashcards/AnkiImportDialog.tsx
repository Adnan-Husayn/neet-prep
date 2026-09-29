import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useFlashcards, type AnkiImportResult } from '@/store/flashcards';

/**
 * Import flashcards from Anki: an .apkg package (decks, cloze and normal
 * notes, and optionally the review progress) or a plain-text / CSV export.
 */
export function AnkiImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const importAnki = useFlashcards((s) => s.importAnki);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [keepProgress, setKeepProgress] = useState(true);
  const [deckName, setDeckName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnkiImportResult | null>(null);

  // Closing (Cancel, Done, Esc, or a click outside) always starts the next import clean.
  useEffect(() => {
    if (!open) reset();
  }, [open]);

  const isPackage = !!file && /\.(apkg|colpkg)$/i.test(file.name);

  function reset() {
    setFile(null);
    setDeckName('');
    setError(null);
    setResult(null);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  async function run() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await importAnki(file, { keepProgress, deckName }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The file could not be imported.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import from Anki</DialogTitle>
          <DialogDescription>
            In Anki choose File → Export, then <strong>Anki Deck Package (.apkg)</strong>, or
            {' '}<strong>Notes in Plain Text (.txt)</strong>. Pictures and audio are not imported.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div role="status" className="space-y-1 text-sm">
            <p className="font-medium">
              Imported {result.imported} card{result.imported === 1 ? '' : 's'} into {result.decks} deck{result.decks === 1 ? '' : 's'}.
            </p>
            {result.duplicates > 0 && <p className="text-muted-foreground">{result.duplicates} already here, skipped.</p>}
            {result.skippedEmpty > 0 && <p className="text-muted-foreground">{result.skippedEmpty} empty card{result.skippedEmpty === 1 ? '' : 's'} skipped.</p>}
            {result.imageCards > 0 && (
              <p className="text-muted-foreground">{result.imageCards} card{result.imageCards === 1 ? '' : 's'} had pictures, shown as “[image]”.</p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="anki-file">Anki file</Label>
              <input
                ref={inputRef}
                id="anki-file"
                type="file"
                accept=".apkg,.colpkg,.txt,.csv,.tsv,text/plain,text/csv"
                className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-muted file:px-3 file:py-1.5 file:text-sm"
                onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(null); }}
              />
            </div>
            {file && !isPackage && (
              <div className="space-y-1.5">
                <Label htmlFor="anki-deck">Deck name</Label>
                <Input
                  id="anki-deck" value={deckName} onChange={(e) => setDeckName(e.target.value)}
                  placeholder={file.name.replace(/\.[^.]+$/, '')}
                />
              </div>
            )}
            {(!file || isPackage) && (
              <div className="flex items-start gap-3">
                <Checkbox id="anki-keep" checked={keepProgress} onCheckedChange={(c) => setKeepProgress(c === true)} />
                <div className="space-y-1">
                  <Label htmlFor="anki-keep">Keep my Anki review progress</Label>
                  <p className="text-xs text-muted-foreground">
                    Carries over each card’s interval, ease and due date. Turn off to start every card as new.
                  </p>
                </div>
              </div>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </div>
        )}

        <DialogFooter>
          {result ? (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button onClick={() => void run()} disabled={!file || busy}>
                <Upload className="mr-2 h-4 w-4" aria-hidden /> {busy ? 'Importing…' : 'Import'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
