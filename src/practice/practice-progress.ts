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

/** False when storage is unavailable or full: progress then lives in memory only. */
function savePractice(p: PracticeProgress): boolean {
  try {
    localStorage.setItem(PRACTICE_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

// A tiny shared store so every component sees the same progress.
let state: PracticeProgress | null = null;
/** Whether storage holds everything `state` does. If not, reading it again would lose tries. */
let saved = true;
const listeners = new Set<() => void>();
const getState = () => (state ??= loadPractice());
/** Storage, not this tab's copy: another tab may have saved since. What this tab could not save is added. */
function latest(): PracticeProgress {
  const stored = loadPractice();
  if (saved) return stored;
  const merged = { ...stored };
  for (const [key, own] of Object.entries(getState()))
    merged[key] = { solved: own.solved || !!stored[key]?.solved, tried: own.tried };
  return merged;
}
function update(fn: (p: PracticeProgress) => PracticeProgress) {
  const prev = latest();
  const next = fn(prev);
  if (next === prev) return;
  state = next;
  saved = savePractice(next);
  listeners.forEach((l) => l());
}
// The browser sends this only for changes made by other tabs; `key` is null when all storage is cleared.
window.addEventListener('storage', (e) => {
  if (e.key !== PRACTICE_KEY && e.key !== null) return;
  state = latest();
  listeners.forEach((l) => l());
});
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** For tests: forget the in-memory copy so the next read comes from storage. */
export function resetPracticeCache() {
  state = null;
  saved = true;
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
