import { useRef, useState } from 'react';
import { useEffect } from 'react';
import { AlertTriangle, Database, Download, FileArchive, ShieldCheck, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/store/auth';
import { usePersistence } from '@/store/persistence';
import {
  backupFileName,
  backupZipName,
  exportBackup,
  importBackup,
  migrateBackupFile,
  packBackupZip,
  parseBackupUpload,
  resetAllData,
  validateBackupFile,
  type ImportMode,
  type MigratedBackup,
} from '@/lib/backup';

/**
 * Data section (spec Section 30): full export as ZIP (default) or JSON, validated import with
 * schema migration, and a guarded reset. The auth table is never exported.
 */
export function DataSettings() {
  const username = useAuth((s) => s.record?.username ?? 'user');
  const fileRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState<'export' | 'import' | 'reset' | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<{
    name: string;
    migrated: MigratedBackup;
    total: number;
    exportedAt: string | null;
  } | null>(null);
  const [mode, setMode] = useState<ImportMode>('replace');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetAck, setResetAck] = useState(false);
  const persistStatus = usePersistence((s) => s.status);
  const requestPersist = usePersistence((s) => s.request);
  const refreshPersist = usePersistence((s) => s.refresh);

  useEffect(() => {
    void refreshPersist();
  }, [refreshPersist]);

  async function onExport(format: 'zip' | 'json') {
    setBusy('export');
    setNotice(null);
    try {
      const file = await exportBackup(username);
      const blob =
        format === 'zip'
          ? new Blob([packBackupZip(file)], { type: 'application/zip' })
          : new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'zip' ? backupZipName() : backupFileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      const total = Object.values(file.data).reduce(
        (n, rows) => n + (Array.isArray(rows) ? rows.length : 0),
        0,
      );
      setNotice({ kind: 'ok', text: `Backup downloaded (${total} records). Keep it somewhere safe.` });
    } catch {
      setNotice({ kind: 'error', text: 'Export failed. Your data is untouched — please try again.' });
    } finally {
      setBusy(null);
    }
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setNotice(null);
    setPending(null);
    setImportErrors([]);
    let parsed: unknown;
    try {
      parsed = parseBackupUpload(new Uint8Array(await f.arrayBuffer()));
    } catch (err) {
      setImportErrors([err instanceof Error ? err.message : 'That file could not be read.']);
      return;
    }
    const validation = validateBackupFile(parsed);
    if (!validation.ok) {
      setImportErrors(validation.errors);
      return;
    }
    const migrated = migrateBackupFile(parsed);
    const total = Object.values(migrated.file.data).reduce(
      (n, rows) => n + (Array.isArray(rows) ? rows.length : 0),
      0,
    );
    setPending({
      name: f.name,
      migrated,
      total,
      exportedAt: validation.exportedAt,
    });
    if (migrated.warnings.length > 0) {
      setNotice({ kind: 'ok', text: `Note: ${migrated.warnings[0]}` });
    }
  }

  async function onImport() {
    if (!pending) return;
    setBusy('import');
    setNotice(null);
    try {
      const result = await importBackup(pending.migrated.file, mode);
      setNotice({
        kind: 'ok',
        text: `Restored ${result.restored} records. Reloading with your data…`,
      });
      setPending(null);
      window.setTimeout(() => window.location.reload(), 1200);
    } catch {
      setNotice({ kind: 'error', text: 'Import failed partway. Export a backup before retrying.' });
    } finally {
      setBusy(null);
    }
  }

  async function onReset() {
    setBusy('reset');
    setNotice(null);
    try {
      await resetAllData();
      setResetOpen(false);
      setNotice({ kind: 'ok', text: 'All data erased. Reloading fresh…' });
      window.setTimeout(() => window.location.reload(), 1200);
    } catch {
      setNotice({ kind: 'error', text: 'Reset failed. Your data is untouched.' });
    } finally {
      setBusy(null);
      setResetAck(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle className="text-base">Data</CardTitle>
          <Badge variant="secondary">Local-first</Badge>
        </div>
        <CardDescription>
          Your data lives in this browser&apos;s IndexedDB and never leaves the device.
          Backups are ZIP (or plain JSON) files you control.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {notice && (
          <p
            role="status"
            className={`text-sm ${notice.kind === 'ok' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}
          >
            {notice.text}
          </p>
        )}

        {/* Storage protection */}
        <div className="grid gap-2" data-testid="storage-protection">
          <div className="flex items-center gap-2 text-sm font-medium">
            {persistStatus === 'granted' ? (
              <ShieldCheck className="size-4 text-green-600" aria-hidden />
            ) : (
              <ShieldAlert className="size-4 text-amber-600" aria-hidden />
            )}
            Storage protection
          </div>
          <p className="text-xs text-muted-foreground">
            {persistStatus === 'granted' &&
              'Protected: your browser has agreed not to clear this app\'s data automatically.'}
            {persistStatus === 'denied' &&
              'Not protected: your browser may clear this app\'s data if the device runs low on space. Export a backup regularly.'}
            {persistStatus === 'unsupported' &&
              'This browser can\'t guarantee storage. Export a backup regularly.'}
            {persistStatus === null && 'Checking…'}
          </p>
          {persistStatus === 'denied' && (
            <div>
              <Button variant="outline" size="sm" onClick={() => void requestPersist()}>
                Ask browser to protect my data
              </Button>
            </div>
          )}
        </div>

        <Separator />

        {/* Export */}
        <div className="grid gap-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Database className="size-4" aria-hidden /> Backup
          </div>
          <p className="text-xs text-muted-foreground">
            Download everything — questions, attempts, mocks, flashcards, notes, planner, stats —
            as one compressed ZIP file. Your login is never included.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => onExport('zip')} disabled={busy !== null}>
              <FileArchive className="size-4" aria-hidden />
              {busy === 'export' ? 'Exporting…' : 'Export backup (.zip)'}
            </Button>
            <Button variant="ghost" onClick={() => onExport('json')} disabled={busy !== null}>
              <Download className="size-4" aria-hidden />
              Export as JSON
            </Button>
          </div>
        </div>

        <Separator />

        {/* Import */}
        <div className="grid gap-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Upload className="size-4" aria-hidden /> Restore
          </div>
          <p className="text-xs text-muted-foreground">
            Restore from a .zip or .json backup file. Older backups are migrated automatically;
            damaged files are rejected before anything is touched.
          </p>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".zip,.json,application/zip,application/json"
              className="hidden"
              onChange={onPickFile}
              aria-label="Choose a backup file"
            />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy !== null}>
              <Upload className="size-4" aria-hidden />
              Choose backup file
            </Button>
          </div>

          {importErrors.length > 0 && (
            <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
              <p className="font-medium">This file can&apos;t be imported:</p>
              <ul className="mt-1 list-disc pl-5">
                {importErrors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {pending && (
            <div className="grid gap-3 rounded-md border p-3">
              <p className="text-sm">
                <span className="font-medium">{pending.name}</span>
                <span className="text-muted-foreground">
                  {' '}· {pending.total} records
                  {pending.exportedAt ? ` · exported ${new Date(pending.exportedAt).toLocaleDateString()}` : ''}
                </span>
              </p>
              <RadioGroup value={mode} onValueChange={(v) => setMode(v as ImportMode)} className="grid gap-2">
                <div className="flex items-start gap-2">
                  <RadioGroupItem value="replace" id="import-replace" />
                  <Label htmlFor="import-replace" className="text-sm font-normal">
                    <span className="font-medium">Replace everything</span>
                    <span className="block text-xs text-muted-foreground">
                      Wipe current data first, then restore the backup. Recommended.
                    </span>
                  </Label>
                </div>
                <div className="flex items-start gap-2">
                  <RadioGroupItem value="merge" id="import-merge" />
                  <Label htmlFor="import-merge" className="text-sm font-normal">
                    <span className="font-medium">Merge</span>
                    <span className="block text-xs text-muted-foreground">
                      Add the backup&apos;s records alongside your current data.
                    </span>
                  </Label>
                </div>
              </RadioGroup>
              <div className="flex gap-2">
                <Button onClick={onImport} disabled={busy !== null}>
                  {busy === 'import' ? 'Restoring…' : 'Import backup'}
                </Button>
                <Button variant="ghost" onClick={() => setPending(null)} disabled={busy !== null}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Reset */}
        <div className="grid gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-red-700 dark:text-red-300">
            <AlertTriangle className="size-4" aria-hidden /> Danger zone
          </div>
          <p className="text-xs text-muted-foreground">
            Permanently erase all study data on this device. Your login stays.
            Export a backup first — there is no undo.
          </p>
          <div>
            <Button variant="destructive" onClick={() => setResetOpen(true)} disabled={busy !== null}>
              <Trash2 className="size-4" aria-hidden />
              Reset all data
            </Button>
          </div>
        </div>
      </CardContent>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Erase all study data?</DialogTitle>
            <DialogDescription>
              This permanently deletes every question attempt, mock, flashcard, note, plan,
              and statistic on this device. Your login is kept. There is no undo —
              export a backup first if you might want this data back.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start gap-2">
            <Checkbox
              id="reset-ack"
              checked={resetAck}
              onCheckedChange={(v) => setResetAck(v === true)}
            />
            <Label htmlFor="reset-ack" className="text-sm font-normal">
              I understand this permanently deletes my data.
            </Label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)} disabled={busy === 'reset'}>
              Keep my data
            </Button>
            <Button variant="destructive" onClick={onReset} disabled={!resetAck || busy === 'reset'}>
              {busy === 'reset' ? 'Erasing…' : 'Erase everything'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
