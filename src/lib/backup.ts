/**
 * Backup export / import / reset (spec Section 30).
 *
 * The `auth` table is deliberately excluded from every backup: credentials
 * (even hashed) never leave the device inside an export file.
 *
 * Async functions here hit IndexedDB; the pure validate/migrate helpers are
 * unit tested separately.
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { db } from '@/db/database';
import { BACKUP_SCHEMA_VERSION, type BackupFile } from '@/types/backup';
import { rebuildAggregates } from './aggregates';
import { toLocalDateKey } from './time';

interface BackupTable {
  table: string;
  key: string;
  label: string;
}

/** Every user-data table that belongs in a backup, in summary order. */
export const BACKUP_TABLES: BackupTable[] = [
  { table: 'settings', key: 'id', label: 'Settings' },
  { table: 'questions', key: 'id', label: 'Questions' },
  { table: 'attempts', key: 'id', label: 'Attempts' },
  { table: 'studySessions', key: 'id', label: 'Study sessions' },
  { table: 'revisionLogs', key: 'id', label: 'Revision logs' },
  { table: 'dailyStats', key: 'date', label: 'Daily stats' },
  { table: 'streak', key: 'id', label: 'Streak' },
  { table: 'mocks', key: 'id', label: 'Mock tests' },
  { table: 'decks', key: 'id', label: 'Flashcard decks' },
  { table: 'flashcards', key: 'id', label: 'Flashcards' },
  { table: 'reviewLog', key: 'id', label: 'Flashcard review history' },
  { table: 'revisionSheets', key: 'id', label: 'Revision sheets' },
  { table: 'diagrams', key: 'id', label: 'Diagrams' },
  { table: 'notes', key: 'id', label: 'Notes' },
  { table: 'mistakes', key: 'id', label: 'Mistakes' },
  { table: 'bookmarks', key: 'id', label: 'Bookmarks' },
  { table: 'plannerTasks', key: 'id', label: 'Planner tasks' },
  { table: 'goals', key: 'id', label: 'Goals' },
  { table: 'achievements', key: 'id', label: 'Achievements' },
  { table: 'chapterStatusOverrides', key: 'chapterId', label: 'Chapter overrides' },
];

export interface TableSummary {
  table: string;
  label: string;
  count: number;
}

export interface BackupValidation {
  ok: boolean;
  errors: string[];
  warnings: string[];
  summary: TableSummary[];
  schemaVersion: number | null;
  exportedAt: string | null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Build a complete backup of every user-data table (auth excluded).
 */
export async function exportBackup(username: string): Promise<BackupFile> {
  const data: Record<string, unknown[]> = {};
  for (const t of BACKUP_TABLES) {
    data[t.table] = await db.table(t.table).toArray();
  }
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    username,
    data: data as BackupFile['data'],
  };
}

/** Suggested download name, e.g. neet-prep-backup-2026-09-29.json. */
export function backupFileName(now: Date = new Date()): string {
  return `neet-prep-backup-${toLocalDateKey(now)}.json`;
}

/** Name of the JSON entry inside a ZIP backup. */
export const ZIP_ENTRY = 'backup.json';
/** Refuse ZIP entries that would inflate beyond this (guards against zip bombs). */
const MAX_UNZIPPED_BYTES = 200 * 1024 * 1024;

/** Suggested ZIP download name, e.g. neet-prep-backup-2026-09-29.zip. */
export function backupZipName(now: Date = new Date()): string {
  return backupFileName(now).replace(/\.json$/, '.zip');
}

/** Pack a backup as a compressed ZIP holding a single backup.json. */
export function packBackupZip(file: BackupFile): Uint8Array {
  return zipSync({ [ZIP_ENTRY]: strToU8(JSON.stringify(file)) }, { level: 9 });
}

function isZip(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

/**
 * Parse an uploaded backup, either a .zip (from packBackupZip) or plain
 * JSON, detected by content rather than extension. Throws an Error with a
 * user-facing message on anything unreadable.
 */
export function parseBackupUpload(bytes: Uint8Array): unknown {
  let text: string;
  if (isZip(bytes)) {
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(bytes, {
        filter: (f) => f.name.endsWith(ZIP_ENTRY) && f.originalSize <= MAX_UNZIPPED_BYTES,
      });
    } catch {
      throw new Error('That ZIP file is damaged and could not be opened.');
    }
    const entry = Object.values(entries)[0];
    if (!entry) throw new Error(`That ZIP file does not contain a ${ZIP_ENTRY}.`);
    text = strFromU8(entry);
  } else {
    text = strFromU8(bytes);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('That file is not a valid backup (expected .zip or .json).');
  }
}

/**
 * Validate parsed JSON as a NEET Prep backup. Never throws — all problems
 * are reported in `errors` so the UI can show them.
 */
export function validateBackupFile(raw: unknown): BackupValidation {
  const result: BackupValidation = {
    ok: false,
    errors: [],
    warnings: [],
    summary: [],
    schemaVersion: null,
    exportedAt: null,
  };
  if (!isRecord(raw)) {
    result.errors.push('That file is not a NEET Prep backup (expected a JSON object).');
    return result;
  }
  const version = raw.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    result.errors.push('Backup is missing a valid schemaVersion.');
    return result;
  }
  result.schemaVersion = version;
  if (version > BACKUP_SCHEMA_VERSION) {
    result.errors.push(
      `This backup was made by a newer app version (schema v${version}); update the app before importing it.`,
    );
    return result;
  }
  if (typeof raw.exportedAt === 'string') result.exportedAt = raw.exportedAt;

  const data = raw.data;
  if (!isRecord(data)) {
    result.errors.push('Backup has no data section.');
    return result;
  }
  for (const key of Object.keys(data)) {
    if (!BACKUP_TABLES.some((t) => t.table === key)) {
      result.warnings.push(`Unknown section "${key}" will be ignored.`);
    }
  }
  for (const t of BACKUP_TABLES) {
    const rows = (data as Record<string, unknown>)[t.table];
    if (rows === undefined) continue; // missing sections are filled by migration
    if (!Array.isArray(rows)) {
      result.errors.push(`Section "${t.table}" must be an array.`);
      continue;
    }
    let bad = 0;
    for (const row of rows) {
      if (!isRecord(row) || typeof row[t.key] !== 'string' || row[t.key] === '') bad += 1;
    }
    if (bad > 0) {
      result.errors.push(
        `Section "${t.table}" has ${bad} row${bad === 1 ? '' : 's'} missing a valid "${t.key}".`,
      );
    }
    result.summary.push({ table: t.table, label: t.label, count: rows.length });
  }
  result.ok = result.errors.length === 0;
  return result;
}

export interface MigratedBackup {
  file: BackupFile;
  warnings: string[];
}

/**
 * Bring a validated older backup up to the current schema. Missing sections
 * become empty arrays; unknown sections are dropped; rows without a primary
 * key are dropped (counted in warnings).
 */
export function migrateBackupFile(raw: unknown): MigratedBackup {
  const warnings: string[] = [];
  const src = raw as { schemaVersion: number; exportedAt?: string; username?: string; data: Record<string, unknown> };
  const data: Record<string, unknown[]> = {};

  for (const t of BACKUP_TABLES) {
    const rows = src.data[t.table];
    if (!Array.isArray(rows)) {
      if (src.schemaVersion < BACKUP_SCHEMA_VERSION) {
        warnings.push(`Backup predates the "${t.label}" section — starting it empty.`);
      }
      data[t.table] = [];
      continue;
    }
    const kept: unknown[] = [];
    let dropped = 0;
    for (const row of rows) {
      if (isRecord(row) && typeof row[t.key] === 'string' && row[t.key] !== '') kept.push(row);
      else dropped += 1;
    }
    if (dropped > 0) {
      warnings.push(`Dropped ${dropped} damaged row${dropped === 1 ? '' : 's'} from "${t.label}".`);
    }
    data[t.table] = kept;
  }

  return {
    file: {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: typeof src.exportedAt === 'string' ? src.exportedAt : new Date().toISOString(),
      username: typeof src.username === 'string' ? src.username : '',
      data: data as BackupFile['data'],
    },
    warnings,
  };
}

export type ImportMode = 'replace' | 'merge';

export interface ImportResult {
  restored: number;
  tables: TableSummary[];
}

/**
 * Write a migrated backup into IndexedDB, then rebuild derived
 * dailyStats + streak so charts, heatmaps and streaks match the raw data.
 *
 * - replace: the current data in every backup table is cleared first.
 * - merge: rows are upserted by primary key; existing rows not present in
 *   the backup are kept.
 */
export async function importBackup(migrated: BackupFile, mode: ImportMode): Promise<ImportResult> {
  let restored = 0;
  const tables: TableSummary[] = [];
  await db.transaction('rw', db.tables, async () => {
    for (const t of BACKUP_TABLES) {
      const rows = ((migrated.data as Record<string, unknown[]>)[t.table] ?? []) as Record<string, unknown>[];
      const table = db.table(t.table);
      if (mode === 'replace') await table.clear();
      else if (rows.length === 0) {
        tables.push({ table: t.table, label: t.label, count: 0 });
        continue;
      }
      if (rows.length > 0) {
        await table.bulkPut(rows);
        restored += rows.length;
      }
      tables.push({ table: t.table, label: t.label, count: rows.length });
    }
  });
  await rebuildAggregates();
  return { restored, tables };
}

/**
 * Erase every user-data table (auth is untouched — the user stays signed
 * in). Derived state is rebuilt afterwards (a no-op on empty tables).
 */
export async function resetAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const t of BACKUP_TABLES) {
      await db.table(t.table).clear();
    }
  });
  await rebuildAggregates();
}
