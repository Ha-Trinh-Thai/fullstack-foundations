import { useCallback, useSyncExternalStore } from 'react';

/** Separate from lesson progress, where every key is read as a lesson. */
export const PRACTICE_KEY = 'foundations:practice';

export interface ScenarioProgress {
  solved: boolean;
  /** Option ids picked so far, for the "tried" marks. */
  tried: string[];
}
export type PracticeProgress = Record<string, ScenarioProgress>;

export function loadPractice(): PracticeProgress {
  try {
    const raw = localStorage.getItem(PRACTICE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    // Keep only well-formed entries; anything else (old formats, hand edits) is dropped.
    const out: PracticeProgress = {};
    for (const [key, v] of Object.entries(parsed as Record<string, unknown>)) {
      const e = v as Partial<ScenarioProgress> | null;
      if (e && typeof e === 'object' && typeof e.solved === 'boolean' && Array.isArray(e.tried))
        out[key] = { solved: e.solved, tried: e.tried.filter((id) => typeof id === 'string') };
    }
    return out;
  } catch {
    return {};
  }
}

function savePractice(p: PracticeProgress): void {
  try {
    localStorage.setItem(PRACTICE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable: keep progress in memory only */
  }
}

// A tiny shared store so every component sees the same progress.
let state: PracticeProgress | null = null;
const listeners = new Set<() => void>();
const getState = () => (state ??= loadPractice());
function update(fn: (p: PracticeProgress) => PracticeProgress) {
  const prev = getState();
  const next = fn(prev);
  if (next === prev) return;
  state = next;
  savePractice(next);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** For tests: forget the in-memory copy so the next read comes from storage. */
export function resetPracticeCache() {
  state = null;
}

export function usePractice() {
  const progress = useSyncExternalStore(subscribe, getState, getState);
  /** A solved scenario opens fresh, without the old "tried" marks. */
  const openScenario = useCallback((key: string) => {
    update((p) => (p[key]?.solved ? { ...p, [key]: { solved: true, tried: [] } } : p));
  }, []);
  const recordTry = useCallback((key: string, optionId: string, correct: boolean) => {
    update((p) => {
      const prev = p[key];
      const tried = prev?.tried ?? [];
      return {
        ...p,
        [key]: {
          solved: correct || !!prev?.solved,
          tried: tried.includes(optionId) ? tried : [...tried, optionId],
        },
      };
    });
  }, []);
  return { progress, openScenario, recordTry };
}
