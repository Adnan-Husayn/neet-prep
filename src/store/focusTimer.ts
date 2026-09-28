/**
 * Focus timer store (spec Section 24). Timestamp-based (`endsAt` epoch ms)
 * so it stays accurate while backgrounded and survives refresh via
 * localStorage. Completing or stopping a focus block logs a StudySession
 * and folds the minutes into the daily aggregate.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import { recordStudyAggregate } from '@/lib/aggregates';
import type { Subject } from '@/types/content';

export type TimerPhase = 'idle' | 'focus' | 'break';
export type FocusPresetId = '25/5' | '50/10' | '90/15' | 'custom';

export const FOCUS_PRESETS: Array<{ id: FocusPresetId; label: string; focusMin: number; breakMin: number }> = [
  { id: '25/5', label: '25 / 5', focusMin: 25, breakMin: 5 },
  { id: '50/10', label: '50 / 10', focusMin: 50, breakMin: 10 },
  { id: '90/15', label: '90 / 15', focusMin: 90, breakMin: 15 },
  { id: 'custom', label: 'Custom', focusMin: 25, breakMin: 5 },
];

interface PersistedTimer {
  phase: 'focus' | 'break';
  endsAt: number;
  durationSec: number;
  focusSec: number;
  breakSec: number;
  subject?: Subject;
  chapter?: string;
  startedAt: string;
}

interface FocusPrefs {
  preset: FocusPresetId;
  customFocusMin: number;
  customBreakMin: number;
  subject?: Subject;
  chapter?: string;
  soundEnabled: boolean;
  notificationEnabled: boolean;
}

const TIMER_KEY = 'neet-prep:focus-timer';
const PREFS_KEY = 'neet-prep:focus-prefs';

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function loadPersisted(): PersistedTimer | null {
  try {
    const raw = storage()?.getItem(TIMER_KEY);
    return raw ? (JSON.parse(raw) as PersistedTimer) : null;
  } catch {
    return null;
  }
}

function loadPrefs(): FocusPrefs {
  const fallback: FocusPrefs = {
    preset: '25/5',
    customFocusMin: 25,
    customBreakMin: 5,
    soundEnabled: true,
    notificationEnabled: false,
  };
  try {
    const raw = storage()?.getItem(PREFS_KEY);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<FocusPrefs>) } : fallback;
  } catch {
    return fallback;
  }
}

function savePrefs(prefs: FocusPrefs): void {
  try {
    storage()?.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* private mode — prefs just don't persist */
  }
}

function clearPersisted(): void {
  try {
    storage()?.removeItem(TIMER_KEY);
  } catch {
    /* ignore */
  }
}

/** Gentle two-tone chime via WebAudio. No audio assets needed. */
function playChime(): void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.22;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
    setTimeout(() => void ctx.close(), 1500);
  } catch {
    /* audio unavailable — the visual state still updates */
  }
}

function notify(title: string, body: string): void {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch {
    /* notifications unavailable */
  }
}

async function logSession(input: {
  subject?: Subject;
  chapter?: string;
  durationSec: number;
  startedAt: string;
  endedAt: string;
}): Promise<void> {
  const secs = Math.max(0, Math.round(input.durationSec));
  if (secs < 30) return; // under 30s isn't a real session
  await db.studySessions.add({
    id: crypto.randomUUID(),
    subject: input.subject,
    chapter: input.chapter,
    durationSec: secs,
    source: 'focus',
    startedAt: input.startedAt,
    endedAt: input.endedAt,
  });
  await recordStudyAggregate(secs, input.endedAt);
}

interface FocusTimerState extends FocusPrefs {
  phase: TimerPhase;
  /** Seconds left, recomputed from endsAt on every tick. */
  remainingSec: number;
  durationSec: number;
  focusSec: number;
  breakSec: number;
  startedAt: string | null;
  /** Set when a phase completes while the page was open. */
  justCompleted: 'focus' | 'break' | null;
  setPreset: (preset: FocusPresetId) => void;
  setCustom: (focusMin: number, breakMin: number) => void;
  setTag: (subject: Subject | undefined, chapter: string | undefined) => void;
  setSoundEnabled: (on: boolean) => void;
  setNotificationEnabled: (on: boolean) => Promise<void>;
  start: () => void;
  tick: () => void;
  /** Stop a focus block early (UI confirms first); logs partial time. */
  stopEarly: () => Promise<void>;
  skipBreak: () => void;
  dismissCompleted: () => void;
}

function persistFromState(s: FocusTimerState): void {
  if (s.phase === 'idle' || !s.startedAt) {
    clearPersisted();
    return;
  }
  const endsAt = Date.now() + s.remainingSec * 1000;
  const persisted: PersistedTimer = {
    phase: s.phase,
    endsAt,
    durationSec: s.durationSec,
    focusSec: s.focusSec,
    breakSec: s.breakSec,
    subject: s.subject,
    chapter: s.chapter,
    startedAt: s.startedAt,
  };
  try {
    storage()?.setItem(TIMER_KEY, JSON.stringify(persisted));
  } catch {
    /* ignore */
  }
}

export const useFocusTimer = create<FocusTimerState>()((set, get) => {
  const prefs = loadPrefs();

  // Rehydrate a timer that survived a refresh.
  const persisted = loadPersisted();
  interface ResumeState {
    phase: TimerPhase;
    remainingSec: number;
    durationSec: number;
    focusSec: number;
    breakSec: number;
    startedAt: string | null;
    justCompleted: 'focus' | 'break' | null;
  }
  const idleResume: ResumeState = { phase: 'idle', remainingSec: 0, durationSec: 0, focusSec: 0, breakSec: 0, startedAt: null, justCompleted: null };
  let initial: ResumeState = idleResume;
  if (persisted) {
    const now = Date.now();
    if (persisted.phase === 'focus') {
      if (persisted.endsAt <= now) {
        // Focus finished while away: log the full block, then resolve the break.
        void logSession({
          subject: persisted.subject,
          chapter: persisted.chapter,
          durationSec: persisted.focusSec,
          startedAt: persisted.startedAt,
          endedAt: new Date(persisted.endsAt).toISOString(),
        });
        const breakEnds = persisted.endsAt + persisted.breakSec * 1000;
        if (breakEnds <= now) {
          initial = { phase: 'idle', remainingSec: 0, durationSec: 0, focusSec: 0, breakSec: 0, startedAt: null, justCompleted: 'break' };
          clearPersisted();
        } else {
          initial = {
            phase: 'break',
            remainingSec: Math.ceil((breakEnds - now) / 1000),
            durationSec: persisted.breakSec,
            focusSec: persisted.focusSec,
            breakSec: persisted.breakSec,
            startedAt: persisted.startedAt,
            justCompleted: 'focus',
          };
        }
      } else {
        initial = {
          phase: 'focus',
          remainingSec: Math.ceil((persisted.endsAt - now) / 1000),
          durationSec: persisted.durationSec,
          focusSec: persisted.focusSec,
          breakSec: persisted.breakSec,
          startedAt: persisted.startedAt,
          justCompleted: null,
        };
      }
    } else if (persisted.endsAt > now) {
      initial = {
        phase: 'break',
        remainingSec: Math.ceil((persisted.endsAt - now) / 1000),
        durationSec: persisted.durationSec,
        focusSec: persisted.focusSec,
        breakSec: persisted.breakSec,
        startedAt: persisted.startedAt,
        justCompleted: null,
      };
    } else {
      clearPersisted();
      initial = { ...initial, justCompleted: 'break' };
    }
  }

  return {
    ...prefs,
    ...initial,

    setPreset: (preset) => {
      set({ preset });
      savePrefs({ ...get(), preset });
    },
    setCustom: (customFocusMin, customBreakMin) => {
      const focusMin = Math.min(180, Math.max(1, Math.round(customFocusMin) || 25));
      const breakMin = Math.min(60, Math.max(1, Math.round(customBreakMin) || 5));
      set({ customFocusMin: focusMin, customBreakMin: breakMin, preset: 'custom' });
      savePrefs({ ...get(), customFocusMin: focusMin, customBreakMin: breakMin, preset: 'custom' });
    },
    setTag: (subject, chapter) => {
      set({ subject, chapter });
      savePrefs({ ...get(), subject, chapter });
    },
    setSoundEnabled: (on) => {
      set({ soundEnabled: on });
      savePrefs({ ...get(), soundEnabled: on });
    },
    setNotificationEnabled: async (on) => {
      if (on && 'Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          /* ignore */
        }
      }
      const enabled = on && 'Notification' in window && Notification.permission === 'granted';
      set({ notificationEnabled: enabled });
      savePrefs({ ...get(), notificationEnabled: enabled });
    },

    start: () => {
      const s = get();
      if (s.phase !== 'idle') return;
      const preset = FOCUS_PRESETS.find((p) => p.id === s.preset) ?? FOCUS_PRESETS[0]!;
      const focusMin = s.preset === 'custom' ? s.customFocusMin : preset.focusMin;
      const breakMin = s.preset === 'custom' ? s.customBreakMin : preset.breakMin;
      const focusSec = focusMin * 60;
      const next = {
        phase: 'focus' as TimerPhase,
        remainingSec: focusSec,
        durationSec: focusSec,
        focusSec,
        breakSec: breakMin * 60,
        startedAt: new Date().toISOString(),
        justCompleted: null as 'focus' | 'break' | null,
      };
      set(next);
      persistFromState({ ...get(), ...next });
    },

    tick: () => {
      const s = get();
      if (s.phase === 'idle' || !s.startedAt) return;
      // Recompute from the persisted endsAt so background throttling can't drift us.
      const persisted = loadPersisted();
      const endsAt = persisted?.phase === s.phase
        ? persisted.endsAt
        : Date.now() + s.remainingSec * 1000;
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (remaining <= 0) {
        void completePhase();
        return;
      }
      if (remaining !== s.remainingSec) set({ remainingSec: remaining });
    },

    stopEarly: async () => {
      const s = get();
      if (s.phase !== 'focus' || !s.startedAt) return;
      const elapsed = s.focusSec - s.remainingSec;
      const endedAt = new Date().toISOString();
      await logSession({
        subject: s.subject,
        chapter: s.chapter,
        durationSec: elapsed,
        startedAt: s.startedAt,
        endedAt,
      });
      clearPersisted();
      set({ phase: 'idle', remainingSec: 0, durationSec: 0, focusSec: 0, breakSec: 0, startedAt: null });
    },

    skipBreak: () => {
      clearPersisted();
      set({ phase: 'idle', remainingSec: 0, durationSec: 0, focusSec: 0, breakSec: 0, startedAt: null, justCompleted: null });
    },

    dismissCompleted: () => set({ justCompleted: null }),
  };

  /** Phase finished naturally: log, chime, notify, and chain into the break. */
  async function completePhase(): Promise<void> {
    const s = get();
    if (s.phase === 'focus' && s.startedAt) {
      const endedAt = new Date().toISOString();
      await logSession({
        subject: s.subject,
        chapter: s.chapter,
        durationSec: s.focusSec,
        startedAt: s.startedAt,
        endedAt,
      });
      if (s.soundEnabled) playChime();
      if (s.notificationEnabled) notify('Focus complete', 'Nice work. Time for a break.');
      const next = {
        phase: 'break' as const,
        remainingSec: s.breakSec,
        durationSec: s.breakSec,
        justCompleted: 'focus' as const,
      };
      set(next);
      persistFromState({ ...get(), ...next });
    } else if (s.phase === 'break') {
      if (s.soundEnabled) playChime();
      if (s.notificationEnabled) notify('Break over', 'Ready when you are.');
      clearPersisted();
      set({ phase: 'idle', remainingSec: 0, durationSec: 0, focusSec: 0, breakSec: 0, startedAt: null, justCompleted: 'break' });
    }
  }
});
