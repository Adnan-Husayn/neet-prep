import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPersistStatus,
  initPersistence,
  PERSIST_ASKED_KEY,
  requestPersistence,
} from '../persistentStorage';

const ls = new Map<string, string>();

/** Fake navigator.storage whose grant state is controllable. */
function fakeStorage(opts: { granted: boolean; grantOnPersist?: boolean }) {
  let granted = opts.granted;
  const persist = vi.fn(async () => {
    if (opts.grantOnPersist) granted = true;
    return granted;
  });
  const persisted = vi.fn(async () => granted);
  vi.stubGlobal('navigator', { storage: { persist, persisted } });
  return { persist, persisted };
}

beforeEach(() => {
  ls.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (ls.has(k) ? (ls.get(k) as string) : null),
    setItem: (k: string, v: string) => void ls.set(k, String(v)),
    removeItem: (k: string) => void ls.delete(k),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('persistent storage', () => {
  it('asks on the first open and records that it asked', async () => {
    const { persist } = fakeStorage({ granted: false, grantOnPersist: true });
    const result = await initPersistence();
    expect(persist).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ status: 'granted', firstOpen: true });
    expect(ls.get(PERSIST_ASKED_KEY)).toBe('granted');
  });

  it('records a refusal on the first open', async () => {
    fakeStorage({ granted: false });
    expect(await initPersistence()).toEqual({ status: 'denied', firstOpen: true });
    expect(ls.get(PERSIST_ASKED_KEY)).toBe('denied');
  });

  it('does not ask again once already granted', async () => {
    const { persist } = fakeStorage({ granted: true });
    ls.set(PERSIST_ASKED_KEY, 'denied'); // an earlier visit
    expect(await initPersistence()).toEqual({ status: 'granted', firstOpen: false });
    expect(persist).not.toHaveBeenCalled();
  });

  it('on later opens retries quietly while not granted, and keeps the first-open record', async () => {
    const { persist } = fakeStorage({ granted: false, grantOnPersist: true });
    ls.set(PERSIST_ASKED_KEY, 'denied');
    expect(await initPersistence()).toEqual({ status: 'granted', firstOpen: false });
    expect(persist).toHaveBeenCalledTimes(1);
    expect(ls.get(PERSIST_ASKED_KEY)).toBe('denied');
  });

  it('reports unsupported when the browser has no storage manager', async () => {
    vi.stubGlobal('navigator', {});
    expect(await getPersistStatus()).toBe('unsupported');
    expect(await requestPersistence()).toBe('unsupported');
    expect(await initPersistence()).toEqual({ status: 'unsupported', firstOpen: true });
  });

  it('never throws when the browser API rejects', async () => {
    vi.stubGlobal('navigator', {
      storage: {
        persist: async () => { throw new Error('nope'); },
        persisted: async () => { throw new Error('nope'); },
      },
    });
    expect(await getPersistStatus()).toBe('denied');
    expect(await requestPersistence()).toBe('denied');
  });

  it('still works when localStorage is unavailable', async () => {
    fakeStorage({ granted: false });
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    expect(await initPersistence()).toEqual({ status: 'denied', firstOpen: true });
  });
});
