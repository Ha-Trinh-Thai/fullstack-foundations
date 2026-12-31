import type { StorySummary } from '../practice/index-types';
import type { Story } from '../practice/types';

/** What the build puts in `virtual:practice-index` for these stories. */
export const summarise = (stories: Story[]): StorySummary[] =>
  stories.map(({ scenarios, ...story }) => ({
    ...story,
    scenarios: scenarios.map(({ id, title }) => ({ id, title })),
  }));

/** What `story-files.ts` holds for these stories. */
export const filesOf = (stories: Story[]) =>
  Object.fromEntries(
    stories.map((story) => [`./stories/${story.id}.ts`, () => Promise.resolve({ story })]),
  );
