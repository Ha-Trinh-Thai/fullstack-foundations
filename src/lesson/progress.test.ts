import { act, renderHook } from '@testing-library/react';
import { lastVisited, loadProgress, MOVED_LESSONS, PROGRESS_KEY, resetProgressCache, saveProgress, useProgress } from './progress';

beforeEach(() => {
  resetProgressCache();
  localStorage.clear();
  vi.restoreAllMocks();
});

test('loadProgress returns {} when getItem throws', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(loadProgress()).toEqual({});
});

test('loadProgress returns {} on corrupt JSON', () => {
  localStorage.setItem(PROGRESS_KEY, '{not json');
  expect(loadProgress()).toEqual({});
});

test('loadProgress returns {} when stored value is not an object', () => {
  localStorage.setItem(PROGRESS_KEY, '[1,2]');
  expect(loadProgress()).toEqual({});
});

test('saveProgress swallows setItem errors', () => {
  const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  expect(() => saveProgress({ 'a/b': { done: true, lastStep: 1 } })).not.toThrow();
  expect(spy).toHaveBeenCalledWith(PROGRESS_KEY, expect.any(String));
});

test('markStep then loadProgress round-trips', () => {
  const { result } = renderHook(() => useProgress());
  act(() => result.current.markStep('t/l', 3));
  expect(loadProgress()['t/l']).toMatchObject({ done: false, lastStep: 3 });
  expect(result.current.progress['t/l'].lastStep).toBe(3);
});

test('setDone toggles done and keeps lastStep', () => {
  const { result } = renderHook(() => useProgress());
  act(() => result.current.markStep('t/l', 2));
  act(() => result.current.setDone('t/l', true));
  expect(loadProgress()['t/l']).toMatchObject({ done: true, lastStep: 2 });
  act(() => result.current.setDone('t/l', false));
  expect(loadProgress()['t/l'].done).toBe(false);
});

test('hook still works in memory when storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  const { result } = renderHook(() => useProgress());
  act(() => result.current.markStep('t/x', 1));
  expect(result.current.progress['t/x'].lastStep).toBe(1);
});

test('lastVisited returns the most recent entry', () => {
  expect(lastVisited({})).toBeNull();
  expect(
    lastVisited({
      'a/x': { done: false, lastStep: 1, at: 10 },
      'b/y': { done: false, lastStep: 4, at: 20 },
    }),
  ).toEqual({ track: 'b', slug: 'y', step: 4 });
});

test('loadProgress drops entries that are not progress objects', () => {
  localStorage.setItem(
    PROGRESS_KEY,
    JSON.stringify({ 'a/null': null, 'a/num': 3, 'a/bad': { lastStep: 'x' }, 'a/ok': { done: true, lastStep: 2 } }),
  );
  expect(loadProgress()).toEqual({ 'a/ok': { done: true, lastStep: 2 } });
});

test('lastVisited survives storage with a null entry', () => {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ 'b/x': null, 'b/y': { done: false, lastStep: 1, at: 5 } }));
  expect(lastVisited(loadProgress())).toEqual({ track: 'b', slug: 'y', step: 1 });
});

test('markStep keeps the furthest step in maxStep while lastStep follows the reader', () => {
  const { result } = renderHook(() => useProgress());
  act(() => result.current.markStep('t/m', 5));
  act(() => result.current.markStep('t/m', 2));
  expect(loadProgress()['t/m']).toMatchObject({ lastStep: 2, maxStep: 5 });
  act(() => result.current.setDone('t/m', true));
  expect(loadProgress()['t/m']).toMatchObject({ done: true, lastStep: 2, maxStep: 5 });
});

test('an old entry without maxStep loads, and markStep starts maxStep from its lastStep', () => {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ 't/o': { done: false, lastStep: 4, at: 1 } }));
  expect(loadProgress()['t/o']).toEqual({ done: false, lastStep: 4, at: 1 });
  const { result } = renderHook(() => useProgress());
  act(() => result.current.markStep('t/o', 1));
  expect(loadProgress()['t/o']).toMatchObject({ lastStep: 1, maxStep: 4 });
});

test('a non-numeric maxStep is dropped on load', () => {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ 't/p': { done: false, lastStep: 2, maxStep: 'x' } }));
  expect(loadProgress()['t/p']).toEqual({ done: false, lastStep: 2 });
});

test('progress of a lesson that moved to Frameworks is kept under its new key', () => {
  expect(MOVED_LESSONS['frontend/effects']).toBe('frameworks/effects');
  localStorage.setItem(
    PROGRESS_KEY,
    JSON.stringify({ 'frontend/effects': { done: true, lastStep: 4, at: 5 }, 'frontend/flexbox': { done: false, lastStep: 2 } }),
  );
  expect(loadProgress()).toEqual({
    'frameworks/effects': { done: true, lastStep: 4, at: 5 },
    'frontend/flexbox': { done: false, lastStep: 2 },
  });
});

test('progress of a Claude lesson is kept when Claude becomes a module of AI', () => {
  localStorage.setItem(
    PROGRESS_KEY,
    JSON.stringify({
      'claude/claude-evals': { done: true, lastStep: 8, at: 5 },
      'claude/claude-rag': { done: false, lastStep: 1 },
      'ai/claude-rag': { done: true, lastStep: 9 },
    }),
  );
  expect(loadProgress()).toEqual({
    'ai/claude-evals': { done: true, lastStep: 8, at: 5 },
    'ai/claude-rag': { done: true, lastStep: 9 },
  });
});

test('a newer entry under the new key wins over the moved one', () => {
  localStorage.setItem(
    PROGRESS_KEY,
    JSON.stringify({ 'frontend/vue-pinia': { done: false, lastStep: 1 }, 'frameworks/vue-pinia': { done: true, lastStep: 6 } }),
  );
  expect(loadProgress()).toEqual({ 'frameworks/vue-pinia': { done: true, lastStep: 6 } });
});
