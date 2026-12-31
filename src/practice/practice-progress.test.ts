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
