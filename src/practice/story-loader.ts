import { useEffect, useState } from 'react';
import { storyFiles } from './story-files';
import type { Story } from './types';

const isStory = (value: unknown): value is Story =>
  typeof value === 'object' && value !== null && 'scenarios' in value;

/** Stories that have arrived, so opening the next scenario needs no wait. */
const loaded = new Map<string, Story>();

export async function loadStory(id: string): Promise<Story> {
  const ready = loaded.get(id);
  if (ready) return ready;
  const file = storyFiles[`./stories/${id}.ts`];
  const story = file && Object.values(await file()).find(isStory);
  if (!story) throw new Error(`No story file for "${id}"`);
  loaded.set(id, story);
  return story;
}

/** Fetches a story ahead of time. A failure stays silent: opening a scenario tries again. */
export function preloadStory(id: string): void {
  loadStory(id).catch(() => {});
}

/** The full story, once it has loaded. */
export function useStory(id: string): { story?: Story; failed: boolean } {
  const [failedId, setFailedId] = useState<string>();
  const [, setArrivedId] = useState<string>();
  const story = loaded.get(id);

  useEffect(() => {
    if (story) return;
    let current = true;
    loadStory(id).then(
      () => current && setArrivedId(id),
      (error: unknown) => {
        if (!current) return;
        console.error('Could not load a Practice story', error);
        setFailedId(id);
      },
    );
    return () => {
      current = false;
    };
  }, [id, story]);

  return { story, failed: !story && failedId === id };
}

/** For tests: the next load starts from the files again. */
export function forgetStories() {
  loaded.clear();
}
