/**
 * Tests for backup export / validate / migrate / import / reset.
 * Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { strToU8, zipSync } from 'fflate';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { BACKUP_SCHEMA_VERSION } from '@/types/backup';
import {
  BACKUP_TABLES,
  exportBackup,
  importBackup,
  migrateBackupFile,
  packBackupZip,
  parseBackupUpload,
  resetAllData,
  validateBackupFile,
} from '../backup';

async function reset() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}

beforeEach(async () => {
  await reset();
});

function validFile(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: '2026-09-29T00:00:00.000Z',
    username: 'abdulrehman',
    data: {
      attempts: [{ id: 'a1', questionId: 'q1', correct: true, timestamp: '2026-09-29T10:00:00.000Z' }],
      notes: [{ id: 'n1', title: 'Hi', updatedAt: '2026-09-29T10:00:00.000Z' }],
      ...overrides,
    },
  };
}

describe('validateBackupFile', () => {
  it('accepts a well-formed backup', () => {
    const v = validateBackupFile(validFile());
    expect(v.ok).toBe(true);
    expect(v.errors).toEqual([]);
    expect(v.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
  });

  it('rejects non-objects and missing versions', () => {
    expect(validateBackupFile(null).ok).toBe(false);
    expect(validateBackupFile([]).ok).toBe(false);
    expect(validateBackupFile({ data: {} }).ok).toBe(false);
    expect(validateBackupFile({ schemaVersion: 0, data: {} }).ok).toBe(false);
  });

  it('rejects backups from a newer app version', () => {
    const v = validateBackupFile({ ...validFile(), schemaVersion: BACKUP_SCHEMA_VERSION + 5 });
    expect(v.ok).toBe(false);
    expect(v.errors[0]).toMatch(/newer app version/);
  });

  it('rejects non-array sections and rows missing their primary key', () => {
    const v = validateBackupFile(validFile({ attempts: { id: 'a1' } }));
    expect(v.ok).toBe(false);
    expect(v.errors.some((e) => e.includes('"attempts"'))).toBe(true);

    const v2 = validateBackupFile(validFile({ notes: [{ title: 'no id' }] }));
    expect(v2.ok).toBe(false);
    expect(v2.errors.some((e) => e.includes('"id"'))).toBe(true);
  });

  it('warns on unknown sections instead of failing', () => {
    const v = validateBackupFile(validFile({ futureTable: [{ id: 'x' }] }));
    expect(v.ok).toBe(true);
    expect(v.warnings.some((w) => w.includes('futureTable'))).toBe(true);
  });
});

describe('migrateBackupFile', () => {
  it('fills sections missing from older backups', () => {
    const { file, warnings } = migrateBackupFile({ ...validFile(), schemaVersion: 1 });
    expect(file.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    for (const t of BACKUP_TABLES) {
      expect(Array.isArray((file.data as Record<string, unknown>)[t.table])).toBe(true);
    }
    expect(warnings.length).toBeGreaterThan(0);
    // Present sections survive migration untouched.
    expect((file.data.attempts ?? [])).toHaveLength(1);
  });

  it('drops damaged rows and reports them', () => {
    const { file, warnings } = migrateBackupFile(
      validFile({ notes: [{ id: 'n1' }, { title: 'broken' }, null] }),
    );
    expect(file.data.notes).toHaveLength(1);
    expect(warnings.some((w) => w.includes('Dropped 2 damaged'))).toBe(true);
  });
});

describe('export / import round-trip', () => {
  it('replace mode restores every table and rebuilds aggregates', async () => {
    await db.attempts.add({ id: 'a1', questionId: 'q1', selectedAnswer: 0, correct: true, timeSpentSec: 20, mode: 'practice', timestamp: '2026-09-29T10:00:00.000Z' });
    await db.notes.add({ id: 'n1', title: 'T', body: 'B', updatedAt: '2026-09-29T10:00:00.000Z' } as never);
    await db.auth.add({ id: 'auth', username: 'abdulrehman' } as never);

    const file = await exportBackup('abdulrehman');
    const v = validateBackupFile(JSON.parse(JSON.stringify(file)));
    expect(v.ok).toBe(true);
    expect(v.summary.find((s) => s.table === 'attempts')?.count).toBe(1);

    // Export must never contain the auth table.
    expect('auth' in file.data).toBe(false);

    await resetAllData();
    expect(await db.attempts.count()).toBe(0);
    // Reset keeps the login intact.
    expect(await db.auth.count()).toBe(1);

    const { file: migrated } = migrateBackupFile(JSON.parse(JSON.stringify(file)));
    const result = await importBackup(migrated, 'replace');
    expect(result.restored).toBeGreaterThanOrEqual(2);
    expect(await db.attempts.get('a1')).toBeDefined();
    expect(await db.notes.get('n1')).toBeDefined();

    // Derived state was rebuilt from the raw records.
    const stat = await db.dailyStats.get('2026-09-29');
    expect(stat?.questionsAttempted).toBe(1);
  });

  it('merge mode upserts without deleting existing rows', async () => {
    await db.notes.add({ id: 'keep', title: 'Old', updatedAt: '2026-09-29T09:00:00.000Z' } as never);
    const { file } = migrateBackupFile(validFile({ notes: [{ id: 'n1', title: 'New' }] }));
    await importBackup(file, 'merge');
    expect(await db.notes.get('keep')).toBeDefined();
    expect(await db.notes.get('n1')).toBeDefined();
  });

  it('replace mode clears tables absent from the backup', async () => {
    await db.notes.add({ id: 'stale', title: 'Old', updatedAt: '2026-09-29T09:00:00.000Z' } as never);
    const { file } = migrateBackupFile(validFile({ notes: [{ id: 'n1', title: 'New' }] }));
    await importBackup(file, 'replace');
    expect(await db.notes.get('stale')).toBeUndefined();
    expect(await db.notes.get('n1')).toBeDefined();
  });
});

describe('zip backups', () => {
  it('round-trips export → zip → parse → validate', async () => {
    await db.notes.put({ id: 'n1', title: 'Zip me' } as never);
    const file = await exportBackup('abdulrehman');
    const zip = packBackupZip(file);
    expect(zip[0]).toBe(0x50); // "PK"
    const parsed = parseBackupUpload(zip);
    expect(parsed).toEqual(file);
    expect(validateBackupFile(parsed).ok).toBe(true);
  });

  it('still accepts plain JSON backups', async () => {
    const file = await exportBackup('abdulrehman');
    const parsed = parseBackupUpload(new TextEncoder().encode(JSON.stringify(file)));
    expect(parsed).toEqual(file);
  });

  it('never includes the auth table', async () => {
    const parsed = parseBackupUpload(packBackupZip(await exportBackup('abdulrehman'))) as {
      data: Record<string, unknown>;
    };
    expect(Object.keys(parsed.data)).not.toContain('auth');
  });

  it('rejects a zip without backup.json', () => {
    const zip = zipSync({ 'other.txt': strToU8('hi') });
    expect(() => parseBackupUpload(zip)).toThrow(/does not contain/);
  });

  it('rejects a damaged zip and non-JSON text', () => {
    const zip = packBackupZip({ schemaVersion: 1, exportedAt: '', username: 'x', data: {} } as never);
    expect(() => parseBackupUpload(zip.slice(0, 20))).toThrow(/damaged/);
    expect(() => parseBackupUpload(strToU8('not json'))).toThrow(/not a valid backup/);
  });
});
