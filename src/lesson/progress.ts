import { useCallback, useSyncExternalStore } from 'react';

export const PROGRESS_KEY = 'foundations:progress';

export interface LessonProgress {
  done: boolean;
  /** The step to resume at: the one viewed last. */
  lastStep: number;
  /** The furthest step ever reached; older entries lack it (fall back to lastStep). */
  maxStep?: number;
  /** epoch ms of the last visit; used for "Continue" */
  at?: number;
}
export type Progress = Record<string, LessonProgress>;

/** Lessons that moved from one track to another: old progress key → new key. */
const MOVED_TO_FRAMEWORKS = [
  'component-model',
  'composition',
  'data-fetching',
  'effects',
  'forms',
  'hooks-rules',
  'memoization',
  'refs-dom',
  'rendering',
  'server-components',
  'state-management',
  'state-props',
  'suspense-errors',
  'testing-components',
  'transitions',
  'vue-async-suspense',
  'vue-components',
  'vue-composables',
  'vue-data-fetching',
  'vue-forms',
  'vue-pinia',
  'vue-provide-inject',
  'vue-reactivity',
  'vue-slots',
  'vue-ssr-nuxt',
  'vue-template-refs',
  'vue-templates',
  'vue-testing',
  'vue-transitions',
  'vue-watchers-lifecycle',
];
export const MOVED_LESSONS: Record<string, string> = Object.fromEntries(
  MOVED_TO_FRAMEWORKS.map((slug) => [`frontend/${slug}`, `frameworks/${slug}`]),
);

/** Tracks that became a module of another track: old track id → new track id. Their lesson slugs did not change. */
export const MOVED_TRACKS: Record<string, string> = { claude: 'ai' };

function movedKey(key: string): string | undefined {
  if (MOVED_LESSONS[key]) return MOVED_LESSONS[key];
  const [track, slug] = key.split('/');
  return slug && Object.hasOwn(MOVED_TRACKS, track) ? `${MOVED_TRACKS[track]}/${slug}` : undefined;
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    // Keep only well-formed entries; anything else (old formats, hand edits) is dropped.
    const out: Progress = {};
    for (const [old, v] of Object.entries(parsed as Record<string, unknown>)) {
      // A lesson that moved track keeps its progress under its new key; an entry already there wins.
      const moved = movedKey(old);
      if (moved && moved in parsed) continue;
      const k = moved ?? old;
      const e = v as Partial<LessonProgress> | null;
      if (e && typeof e === 'object' && typeof e.done === 'boolean' && typeof e.lastStep === 'number')
        out[k] = {
          done: e.done,
          lastStep: e.lastStep,
          ...(typeof e.maxStep === 'number' && { maxStep: e.maxStep }),
          ...(typeof e.at === 'number' && { at: e.at }),
        };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable: keep progress in memory only */
  }
}

export function lastVisited(p: Progress): { track: string; slug: string; step: number } | null {
  let best: [string, LessonProgress] | null = null;
  for (const entry of Object.entries(p))
    if ((entry[1].at ?? 0) > (best?.[1].at ?? -1)) best = entry;
  if (!best) return null;
  const [track, slug] = best[0].split('/');
  return { track, slug, step: best[1].lastStep };
}

// A tiny shared store so every component sees the same progress.
let state: Progress | null = null;
const listeners = new Set<() => void>();
const getState = () => (state ??= loadProgress());
function update(fn: (p: Progress) => Progress) {
  state = fn(getState());
  saveProgress(state);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** For tests: forget the in-memory copy so the next read comes from storage. */
export function resetProgressCache() {
  state = null;
}

export function useProgress() {
  const progress = useSyncExternalStore(subscribe, getState, getState);
  const markStep = useCallback((key: string, step: number) => {
    update((p) => {
      const prev = p[key];
      const maxStep = Math.max(prev?.maxStep ?? prev?.lastStep ?? 0, step);
      return { ...p, [key]: { done: prev?.done ?? false, lastStep: step, maxStep, at: Date.now() } };
    });
  }, []);
  const setDone = useCallback((key: string, done: boolean) => {
    update((p) => ({ ...p, [key]: { ...p[key], lastStep: p[key]?.lastStep ?? 0, done } }));
  }, []);
  return { progress, markStep, setDone };
}
