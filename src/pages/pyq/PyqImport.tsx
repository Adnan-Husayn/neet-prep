import { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/db/database';
import { pyqRowToQuestion, validatePyqImport, type PyqImportResult } from '@/lib/pyqImport';

const FORMAT_DOC = `[
  {
    "id": "your-unique-id-1",
    "exam": "NEET-UG",
    "year": 2024,
    "subject": "physics",
    "unit": "Unit name",
    "chapter": "Chapter name",
    "topic": "Topic name",
    "question": "The full question text goes here",
    "options": ["First option", "Second option", "Third option", "Fourth option"],
    "correctAnswer": 0,
    "explanation": "Why this option is correct",
    "concept": "Optional concept label",
    "difficulty": "medium"
  }
]`;

/**
 * PYQ JSON import (spec Section 9). Paste or upload a JSON array; rows are
 * validated one by one, sample rows ("sample": true) are skipped, duplicate
 * ids are skipped, and every problem is reported with its row number.
 */
export default function PyqImport({ onImported }: { onImported: () => void }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<PyqImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function pickFile() {
    fileRef.current?.click();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => setError('Could not read that file. Try pasting the JSON instead.');
    reader.readAsText(file);
    e.target.value = '';
  }

  async function validate() {
    setError(null);
    setResult(null);
    setDone(null);
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      setError('That is not valid JSON. Check for missing commas or brackets and try again.');
      return;
    }
    const existing = await db.questions.filter((q) => q.isPYQ).primaryKeys();
    setResult(validatePyqImport(data, new Set(existing.map(String))));
  }

  async function doImport() {
    if (!result || result.valid.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const rows = result.valid.map(pyqRowToQuestion);
      await db.questions.bulkPut(rows);
      setDone(rows.length);
      setResult(null);
      setText('');
      onImported();
    } catch {
      setError('Could not save the import to your device. Storage may be full — try removing old data and import again.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Import PYQs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <details className="rounded-xl border p-3">
          <summary className="cursor-pointer text-sm font-semibold">JSON format documentation</summary>
          <p className="mt-2 text-xs text-muted-foreground">
            Paste a JSON <em>array</em> of question objects. Rows with <code>"sample": true</code> are treated as
            format examples and never imported. Rows whose <code>id</code> is already in your vault are skipped as
            duplicates. Required fields: <code>id, exam, year, subject, unit, chapter, topic, question, options (4),
            correctAnswer (0–3), explanation, difficulty</code>. Optional: <code>concept</code>.
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs">{FORMAT_DOC}</pre>
        </details>

        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onFile} aria-label="Upload JSON file" />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={pickFile}>
            <FileUp className="h-4 w-4" aria-hidden="true" />
            Upload .json
          </Button>
        </div>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="…or paste your JSON array here"
          rows={6}
          className="font-mono text-xs"
          aria-label="Paste PYQ JSON"
        />

        {error && (
          <p className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-50 p-3 text-sm dark:bg-red-950/30" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
        {done !== null && (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 p-3 text-sm dark:bg-emerald-950/30" role="status">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Imported {done} question{done === 1 ? '' : 's'} into your vault.
          </p>
        )}

        {result && (
          <div className="space-y-2 rounded-xl border p-3 text-sm" aria-live="polite">
            <p>
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">{result.valid.length} valid</span>
              {' · '}
              <span className="font-semibold text-red-700 dark:text-red-300">{result.errors.length} with errors</span>
              {result.skippedSamples > 0 && ` · ${result.skippedSamples} sample row${result.skippedSamples === 1 ? '' : 's'} skipped`}
              {result.skippedDuplicates > 0 && ` · ${result.skippedDuplicates} duplicate${result.skippedDuplicates === 1 ? '' : 's'} skipped`}
            </p>
            {result.errors.length > 0 && (
              <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
                {result.errors.map((e, i) => (
                  <li key={i} className="rounded bg-muted px-2 py-1">
                    <span className="font-semibold">Row {e.row}</span> ({e.id}): {e.message}
                  </li>
                ))}
              </ul>
            )}
            {result.valid.length > 0 && (
              <Button onClick={() => void doImport()} disabled={importing}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                {importing ? 'Importing…' : `Import ${result.valid.length} question${result.valid.length === 1 ? '' : 's'}`}
              </Button>
            )}
            {result.valid.length === 0 && result.errors.length === 0 && (
              <p className="text-muted-foreground">Nothing new to import — every row was a sample or a duplicate.</p>
            )}
          </div>
        )}

        <Button onClick={() => void validate()} disabled={!text.trim()}>
          Validate
        </Button>
      </CardContent>
    </Card>
  );
}
