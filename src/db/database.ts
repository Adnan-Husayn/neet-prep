import Dexie, { type Table } from 'dexie';
import type { AuthRecord } from '@/types/auth';
import type { AppSettings } from '@/types/settings';

/**
 * IndexedDB database (spec Section 1: Dexie for substantive persistence).
 *
 * Phase 2 starts the schema with authentication + settings only.
 * Phase 3 extends it with the full content/activity schema via a version upgrade.
 */
export class NeetPrepDatabase extends Dexie {
  auth!: Table<AuthRecord, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('neet-prep');
    this.version(1).stores({
      auth: 'id',
      settings: 'id',
    });
  }
}

export const db = new NeetPrepDatabase();
