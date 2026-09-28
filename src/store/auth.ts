import { create } from 'zustand';
import { db } from '@/db/database';
import {
  generateSalt,
  generateSessionToken,
  hashPassword,
  verifyPassword,
} from '@/lib/crypto';
import { DEFAULT_DISPLAY_NAME } from '@/lib/onboarding';
import type { AuthRecord } from '@/types/auth';

/**
 * Local authentication (spec Section 2).
 *
 * - Default credentials (abdulrehman / rehman) are seeded ONLY on first launch.
 * - A developer test login (adnan) is seeded if missing. It is a second way in
 *   to the SAME study data (single-user app), not a separate profile.
 * - Only a salted SHA-256 hash is stored — never the plain-text password.
 * - The session persists locally (IndexedDB row + a localStorage token) until logout.
 * - This is a local privacy lock, not genuine client-side security.
 */
export const DEFAULT_USERNAME = 'abdulrehman';
/** Default password, used only to seed the first-launch hash. Never stored. */
const DEFAULT_PASSWORD = 'rehman';
export const TEST_USERNAME = 'adnan';
/** Test password, used only to seed the test login's hash. Never stored. */
const TEST_PASSWORD = 'husayn';
const SESSION_STORAGE_KEY = 'neet-prep-session';

type AuthStatus = 'loading' | 'unauthenticated' | 'ready';

interface AuthState {
  status: AuthStatus;
  record: AuthRecord | null;
  error: string | null;
  init: () => Promise<void>;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  changeDisplayName: (displayName: string) => Promise<void>;
  changeUsername: (username: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  dismissPasswordNudge: () => Promise<void>;
  clearError: () => void;
}

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(SESSION_STORAGE_KEY, token);
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    /* private-mode storage — session simply won't persist */
  }
}

/** Seed the default credentials on first launch only. */
async function seedIfNeeded(): Promise<AuthRecord> {
  const existing = await db.auth.get('local');
  if (existing) return existing;
  const now = new Date().toISOString();
  const salt = generateSalt();
  const record: AuthRecord = {
    id: 'local',
    username: DEFAULT_USERNAME,
    displayName: DEFAULT_DISPLAY_NAME,
    passwordSalt: salt,
    passwordHash: await hashPassword(DEFAULT_PASSWORD, salt),
    sessionToken: null,
    passwordChangedAt: null,
    passwordNudgeDismissed: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.auth.add(record);
  return record;
}

/** Seed the developer test login if it doesn't exist yet (also on existing installs). */
async function seedTestUserIfNeeded(): Promise<AuthRecord> {
  const existing = await db.auth.get('test');
  if (existing) return existing;
  const now = new Date().toISOString();
  const salt = generateSalt();
  const record: AuthRecord = {
    id: 'test',
    username: TEST_USERNAME,
    displayName: 'Adnan',
    passwordSalt: salt,
    passwordHash: await hashPassword(TEST_PASSWORD, salt),
    sessionToken: null,
    passwordChangedAt: now, // no "change your default password" nudge
    passwordNudgeDismissed: true,
    createdAt: now,
    updatedAt: now,
  };
  await db.auth.add(record);
  return record;
}

async function saveRecord(record: AuthRecord): Promise<AuthRecord> {
  const next = { ...record, updatedAt: new Date().toISOString() };
  await db.auth.put(next);
  return next;
}

export const useAuth = create<AuthState>()((set, get) => ({
  status: 'loading',
  record: null,
  error: null,

  init: async () => {
    try {
      const record = await seedIfNeeded();
      const testRecord = await seedTestUserIfNeeded();
      const token = readStoredToken();
      const active = [record, testRecord].find((r) => token && r.sessionToken === token);
      if (active) {
        set({ record: active, status: 'ready', error: null });
      } else {
        set({ record, status: 'unauthenticated', error: null });
      }
    } catch {
      set({ status: 'unauthenticated', error: 'Could not open local storage. Please reload.' });
    }
  },

  login: async (username, password) => {
    set({ error: null });
    try {
      const candidates = [
        (await db.auth.get('local')) ?? (await seedIfNeeded()),
        (await db.auth.get('test')) ?? (await seedTestUserIfNeeded()),
      ];
      const wanted = username.trim().toLowerCase();
      const record = candidates.find((r) => r.username.toLowerCase() === wanted);
      const passwordOk =
        !!record && (await verifyPassword(password, record.passwordSalt, record.passwordHash));
      if (!record || !passwordOk) {
        // Generic message — never reveal whether the username or password was wrong.
        set({ error: 'Invalid username or password.' });
        return false;
      }
      const sessionToken = generateSessionToken();
      const next = await saveRecord({ ...record, sessionToken });
      writeStoredToken(sessionToken);
      set({ record: next, status: 'ready', error: null });
      return true;
    } catch {
      set({ error: 'Could not open local storage. Please reload and try again.' });
      return false;
    }
  },

  logout: async () => {
    const { record } = get();
    if (record) {
      await saveRecord({ ...record, sessionToken: null });
    }
    writeStoredToken(null);
    set({ record: null, status: 'unauthenticated', error: null });
  },

  changeDisplayName: async (displayName) => {
    const { record } = get();
    if (!record) throw new Error('You are not signed in.');
    const name = displayName.trim();
    if (!name) throw new Error('Display name cannot be empty.');
    if (name.length > 40) throw new Error('Display name must be 40 characters or fewer.');
    set({ record: await saveRecord({ ...record, displayName: name }) });
  },

  changeUsername: async (username) => {
    const { record } = get();
    if (!record) throw new Error('You are not signed in.');
    const name = username.trim();
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(name)) {
      throw new Error('Username must be 3–32 characters: letters, numbers, . _ -');
    }
    const others = (await db.auth.toArray()).filter((r) => r.id !== record.id);
    if (others.some((r) => r.username.toLowerCase() === name.toLowerCase())) {
      throw new Error('That username is already taken.');
    }
    set({ record: await saveRecord({ ...record, username: name }) });
  },

  changePassword: async (currentPassword, newPassword) => {
    const { record } = get();
    if (!record) throw new Error('You are not signed in.');
    const currentOk = await verifyPassword(
      currentPassword,
      record.passwordSalt,
      record.passwordHash,
    );
    if (!currentOk) throw new Error('Current password is incorrect.');
    if (newPassword.length < 4) throw new Error('New password must be at least 4 characters.');
    if (newPassword.length > 128) throw new Error('New password must be 128 characters or fewer.');
    const salt = generateSalt();
    set({
      record: await saveRecord({
        ...record,
        passwordSalt: salt,
        passwordHash: await hashPassword(newPassword, salt),
        passwordChangedAt: new Date().toISOString(),
      }),
    });
  },

  dismissPasswordNudge: async () => {
    const { record } = get();
    if (!record) return;
    set({ record: await saveRecord({ ...record, passwordNudgeDismissed: true }) });
  },

  clearError: () => set({ error: null }),
}));
