import { act, renderHook } from '@testing-library/react';
import { stories } from './stories';
import { storyFiles } from './story-files';
import { forgetStories, loadStory, preloadStory, useStory } from './story-loader';

const file = './stories/sale-day.ts';
const saleDay = stories.find((s) => s.id === 'sale-day')!;
const original = storyFiles[file];

beforeEach(forgetStories);
afterEach(() => {
  storyFiles[file] = original;
  vi.restoreAllMocks();
});

test('every story can be loaded by its id', async () => {
  expect(await Promise.all(stories.map((s) => loadStory(s.id)))).toEqual(stories);
  expect(Object.keys(storyFiles)).toHaveLength(stories.length);
});

test('an id without a file is an error', async () => {
  await expect(loadStory('nope')).rejects.toThrow('nope');
});

test('useStory gives nothing at first, then the story', async () => {
  const { result } = renderHook(() => useStory('sale-day'));
  expect(result.current).toEqual({ story: undefined, failed: false });
  await act(() => loadStory('sale-day'));
  expect(result.current).toEqual({ story: saleDay, failed: false });
});

test('a story loaded before is there on the first render', async () => {
  await loadStory('sale-day');
  const { result } = renderHook(() => useStory('sale-day'));
  expect(result.current.story).toBe(saleDay);
});

test('useStory reports a failed load', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  storyFiles[file] = () => Promise.reject(new Error('offline'));
  const { result } = renderHook(() => useStory('sale-day'));
  await act(async () => {});
  expect(result.current).toEqual({ story: undefined, failed: true });
  expect(logged).toHaveBeenCalledOnce();
});

test('a failed preload is silent and does not stop a later load', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  storyFiles[file] = () => Promise.reject(new Error('offline'));
  preloadStory('sale-day');
  await act(async () => {});
  expect(logged).not.toHaveBeenCalled();
  storyFiles[file] = original;
  expect(await loadStory('sale-day')).toBe(saleDay);
});
