import { act, renderHook } from '@testing-library/react';
import { loadPractice, PRACTICE_KEY, resetPracticeCache, usePractice } from './practice-progress';

beforeEach(() => {
  resetPracticeCache();
  localStorage.clear();
  vi.restoreAllMocks();
});

const practice = () => renderHook(() => usePractice()).result;

test('a wrong try is recorded once', () => {
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'wrong-a', false));
  expect(result.current.progress['demo/one']).toEqual({ solved: false, tried: ['wrong-a'] });
  act(() => result.current.recordTry('demo/one', 'wrong-a', false));
  expect(result.current.progress['demo/one'].tried).toEqual(['wrong-a']);
  expect(loadPractice()['demo/one']).toEqual({ solved: false, tried: ['wrong-a'] });
});

test('solved never reverts', () => {
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  expect(result.current.progress['demo/one'].solved).toBe(true);
  act(() => result.current.recordTry('demo/one', 'wrong-b', false));
  expect(result.current.progress['demo/one']).toEqual({ solved: true, tried: ['right', 'wrong-b'] });
});

test('openScenario empties tried only when the scenario is solved', () => {
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  act(() => result.current.recordTry('demo/two', 'wrong-a', false));
  act(() => result.current.openScenario('demo/one'));
  act(() => result.current.openScenario('demo/two'));
  act(() => result.current.openScenario('demo/never'));
  expect(result.current.progress).toEqual({
    'demo/one': { solved: true, tried: [] },
    'demo/two': { solved: false, tried: ['wrong-a'] },
  });
  expect(loadPractice()).toEqual(result.current.progress);
});

test('the actions keep their identity between renders, so effects can depend on them', () => {
  const result = practice();
  const { openScenario, recordTry } = result.current;
  act(() => result.current.recordTry('demo/one', 'right', true));
  expect(result.current.openScenario).toBe(openScenario);
  expect(result.current.recordTry).toBe(recordTry);
});

test('loadPractice keeps only well-formed entries', () => {
  localStorage.setItem(
    PRACTICE_KEY,
    '{"a/b":{"solved":true,"tried":["x"]},"c/d":5,"e/f":{"solved":"yes"}}',
  );
  expect(loadPractice()).toEqual({ 'a/b': { solved: true, tried: ['x'] } });
});

test.each(['not json', '[]', 'null', '5'])('loadPractice returns {} for %s', (raw) => {
  localStorage.setItem(PRACTICE_KEY, raw);
  expect(loadPractice()).toEqual({});
});

test('loadPractice drops non-string entries in tried', () => {
  localStorage.setItem(PRACTICE_KEY, '{"a/b":{"solved":false,"tried":["x",3,null,{}]}}');
  expect(loadPractice()).toEqual({ 'a/b': { solved: false, tried: ['x'] } });
});

test('loadPractice returns {} when storage cannot be read', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(loadPractice()).toEqual({});
});

test('progress stays in memory when storage cannot be written', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  expect(result.current.progress['demo/one']).toEqual({ solved: true, tried: ['right'] });
});

test('practice never writes to the lesson progress key', () => {
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  act(() => result.current.openScenario('demo/one'));
  expect(localStorage.getItem('foundations:progress')).toBeNull();
});

/** What another tab does: write its own list, then the browser tells this tab. */
const otherTabSaves = (progress: object) =>
  localStorage.setItem(PRACTICE_KEY, JSON.stringify(progress));
const browserTellsThisTab = (key: string | null = PRACTICE_KEY) =>
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key })));

test('saving keeps what another tab saved in the meantime', () => {
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  otherTabSaves({ ...loadPractice(), 'demo/two': { solved: true, tried: ['right'] } });
  act(() => result.current.recordTry('demo/three', 'wrong-a', false));
  const all = {
    'demo/one': { solved: true, tried: ['right'] },
    'demo/two': { solved: true, tried: ['right'] },
    'demo/three': { solved: false, tried: ['wrong-a'] },
  };
  expect(loadPractice()).toEqual(all);
  expect(result.current.progress).toEqual(all);
});

test('a scenario solved in another tab stays solved after a wrong try here', () => {
  const result = practice();
  otherTabSaves({ 'demo/one': { solved: true, tried: ['right'] } });
  act(() => result.current.recordTry('demo/one', 'wrong-a', false));
  expect(loadPractice()['demo/one']).toEqual({ solved: true, tried: ['right', 'wrong-a'] });
});

test('progress saved in another tab shows up here', () => {
  const result = practice();
  otherTabSaves({ 'demo/one': { solved: true, tried: [] } });
  browserTellsThisTab();
  expect(result.current.progress).toEqual({ 'demo/one': { solved: true, tried: [] } });
});

test('clearing storage in another tab empties progress here', () => {
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  localStorage.clear();
  // The browser reports a full clear with no key.
  browserTellsThisTab(null);
  expect(result.current.progress).toEqual({});
});

test('a change to another key is ignored', () => {
  const result = practice();
  const before = result.current.progress;
  browserTellsThisTab('foundations:progress');
  expect(result.current.progress).toBe(before);
});

test('tries that could not be saved are not lost by the next try', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  const result = practice();
  act(() => result.current.recordTry('demo/one', 'right', true));
  act(() => result.current.recordTry('demo/two', 'wrong-a', false));
  expect(Object.keys(result.current.progress)).toEqual(['demo/one', 'demo/two']);
});

test('after a failed save, the next one keeps both tabs’ progress', () => {
  const result = practice();
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  act(() => result.current.recordTry('demo/one', 'right', true));
  act(() => result.current.recordTry('demo/two', 'wrong-a', false));
  full.mockRestore();
  otherTabSaves({
    'demo/two': { solved: true, tried: ['right'] },
    'demo/three': { solved: true, tried: [] },
  });
  browserTellsThisTab();
  const both = {
    'demo/one': { solved: true, tried: ['right'] },
    'demo/two': { solved: true, tried: ['wrong-a'] },
    'demo/three': { solved: true, tried: [] },
  };
  expect(result.current.progress).toEqual(both);
  act(() => result.current.recordTry('demo/four', 'wrong-a', false));
  expect(loadPractice()).toEqual({ ...both, 'demo/four': { solved: false, tried: ['wrong-a'] } });
});
