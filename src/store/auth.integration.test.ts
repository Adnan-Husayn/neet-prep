/**
 * Integration tests for the Phase 2 auth + settings flow, running against a
 * fake IndexedDB. Covers: first-launch seeding, login success/failure,
 * persistent session restore, password change, profile edits, nudge
 * dismissal, logout, and the settings round-trip.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/db/database';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';

// Minimal localStorage stub (vitest runs in node env).
const ls = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => (ls.has(k) ? (ls.get(k) as string) : null),
  setItem: (k: string, v: string) => void ls.set(k, String(v)),
  removeItem: (k: string) => void ls.delete(k),
  clear: () => ls.clear(),
});

beforeEach(async () => {
  ls.clear();
  await db.auth.clear();
  await db.settings.clear();
  useAuth.setState({ status: 'loading', record: null, error: null });
  useSettings.setState({ loaded: false, settings: null });
});

describe('local auth flow', () => {
  it('seeds abdulrehman / rehman on first launch and starts unauthenticated', async () => {
    await useAuth.getState().init();
    const { status, record } = useAuth.getState();
    expect(status).toBe('unauthenticated');
    expect(record?.username).toBe('abdulrehman');
    expect(record?.passwordChangedAt).toBeNull();
    // The plain-text password is never stored — only its salted hash.
    expect(record?.passwordHash).not.toContain('rehman');
    expect(record?.passwordSalt).not.toContain('rehman');
  });

  it('rejects a wrong password with a generic error', async () => {
    await useAuth.getState().init();
    const ok = await useAuth.getState().login('abdulrehman', 'wrong');
    expect(ok).toBe(false);
    expect(useAuth.getState().status).toBe('unauthenticated');
    expect(useAuth.getState().error).toBe('Invalid username or password.');
  });

  it('rejects a wrong username with the same generic error', async () => {
    await useAuth.getState().init();
    const ok = await useAuth.getState().login('someone', 'rehman');
    expect(ok).toBe(false);
    expect(useAuth.getState().error).toBe('Invalid username or password.');
  });

  it('logs in with the default credentials and persists the session', async () => {
    await useAuth.getState().init();
    const ok = await useAuth.getState().login('abdulrehman', 'rehman');
    expect(ok).toBe(true);
    expect(useAuth.getState().status).toBe('ready');

    // Simulate a browser restart: drop in-memory state, keep storage.
    useAuth.setState({ status: 'loading', record: null });
    await useAuth.getState().init();
    expect(useAuth.getState().status).toBe('ready');
    expect(useAuth.getState().record?.username).toBe('abdulrehman');
  });

  it('changes the password only with the correct current password', async () => {
    await useAuth.getState().init();
    await useAuth.getState().login('abdulrehman', 'rehman');

    await expect(
      useAuth.getState().changePassword('wrong-current', 'newpass1'),
    ).rejects.toThrow('Current password is incorrect.');

    await useAuth.getState().changePassword('rehman', 'newpass1');
    expect(useAuth.getState().record?.passwordChangedAt).not.toBeNull();

    // Old password stops working, new one works.
    useAuth.setState({ status: 'loading', record: null });
    await useAuth.getState().init(); // session still valid
    await useAuth.getState().logout();
    expect(await useAuth.getState().login('abdulrehman', 'rehman')).toBe(false);
    expect(await useAuth.getState().login('abdulrehman', 'newpass1')).toBe(true);
  });

  it('edits display name and username with validation', async () => {
    await useAuth.getState().init();
    await useAuth.getState().login('abdulrehman', 'rehman');

    await useAuth.getState().changeDisplayName('  Abdul  ');
    expect(useAuth.getState().record?.displayName).toBe('Abdul');
    await expect(useAuth.getState().changeDisplayName('  ')).rejects.toThrow();

    await useAuth.getState().changeUsername('abdulrehman2');
    expect(useAuth.getState().record?.username).toBe('abdulrehman2');
    await expect(useAuth.getState().changeUsername('ab')).rejects.toThrow();
  });

  it('dismisses the default-password nudge exactly once', async () => {
    await useAuth.getState().init();
    await useAuth.getState().login('abdulrehman', 'rehman');
    expect(useAuth.getState().record?.passwordNudgeDismissed).toBe(false);
    await useAuth.getState().dismissPasswordNudge();
    expect(useAuth.getState().record?.passwordNudgeDismissed).toBe(true);
  });

  it('logs out and clears the session everywhere', async () => {
    await useAuth.getState().init();
    await useAuth.getState().login('abdulrehman', 'rehman');
    await useAuth.getState().logout();
    expect(useAuth.getState().status).toBe('unauthenticated');
    expect(useAuth.getState().record).toBeNull();
    expect(ls.get('neet-prep-session')).toBeUndefined();

    // A restart after logout stays logged out.
    await useAuth.getState().init();
    expect(useAuth.getState().status).toBe('unauthenticated');
  });
});

describe('settings flow', () => {
  it('loads sensible defaults on first launch', async () => {
    await useSettings.getState().load();
    const s = useSettings.getState().settings;
    expect(s?.setupCompleted).toBe(false);
    expect(s?.targetScore).toBe(650);
    expect(s?.targetYear).toBeGreaterThanOrEqual(new Date().getFullYear());
  });

  it('updates fields and completes setup', async () => {
    await useSettings.getState().load();
    await useSettings.getState().update({ targetScore: 700, dailyStudyMinutes: 300 });
    expect(useSettings.getState().settings?.targetScore).toBe(700);

    await useSettings.getState().completeSetup({
      targetYear: 2027,
      prepLevel: 'advanced',
      subjectConfidence: { physics: 2, chemistry: 4, biology: 5 },
    });
    const s = useSettings.getState().settings;
    expect(s?.setupCompleted).toBe(true);
    expect(s?.prepLevel).toBe('advanced');
    // Untouched fields survive the partial update.
    expect(s?.targetScore).toBe(700);
  });

  it('round-trips through IndexedDB', async () => {
    await useSettings.getState().load();
    await useSettings.getState().update({ dailyQuestionTarget: 120 });
    const row = await db.settings.get('settings');
    expect(row?.dailyQuestionTarget).toBe(120);
  });
});

describe('test login (adnan)', () => {
  it('is seeded alongside the default user, hash only', async () => {
    await useAuth.getState().init();
    const test = await db.auth.get('test');
    expect(test?.username).toBe('adnan');
    expect(test?.passwordHash).not.toContain('husayn');
    expect(await db.auth.get('local')).toBeDefined();
  });

  it('is added to an existing install that only has the default user', async () => {
    await useAuth.getState().init();
    await db.auth.delete('test');
    useAuth.setState({ status: 'loading', record: null, error: null });
    await useAuth.getState().init();
    expect((await db.auth.get('test'))?.username).toBe('adnan');
    expect(await db.auth.count()).toBe(2);
  });

  it('logs in as adnan / husayn and restores that session', async () => {
    await useAuth.getState().init();
    expect(await useAuth.getState().login('adnan', 'husayn')).toBe(true);
    expect(useAuth.getState().record?.id).toBe('test');
    useAuth.setState({ status: 'loading', record: null, error: null });
    await useAuth.getState().init();
    expect(useAuth.getState().status).toBe('ready');
    expect(useAuth.getState().record?.username).toBe('adnan');
  });

  it("does not accept one user's password for the other", async () => {
    await useAuth.getState().init();
    expect(await useAuth.getState().login('adnan', 'rehman')).toBe(false);
    expect(await useAuth.getState().login('abdulrehman', 'husayn')).toBe(false);
  });

  it('password change on adnan leaves the default user untouched', async () => {
    await useAuth.getState().init();
    await useAuth.getState().login('adnan', 'husayn');
    const before = await db.auth.get('local');
    await useAuth.getState().changePassword('husayn', 'newpass');
    expect(await db.auth.get('local')).toEqual(before);
    await useAuth.getState().logout();
    expect(await useAuth.getState().login('adnan', 'newpass')).toBe(true);
  });

  it('cannot rename a user to a taken username', async () => {
    await useAuth.getState().init();
    await useAuth.getState().login('adnan', 'husayn');
    await expect(useAuth.getState().changeUsername('abdulrehman')).rejects.toThrow(/taken/);
  });
});
