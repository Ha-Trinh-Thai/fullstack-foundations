import type { PracticeProgress } from './practice-progress';
import type { StorySummary } from './index-types';

/** The key a scenario's progress is saved under. */
export const scenarioKey = (storyId: string, scenarioId: string) => `${storyId}/${scenarioId}`;

// Generic, so they work on the index and on a full story alike.
type ScenarioOf<S extends StorySummary> = S['scenarios'][number];

export function findStory<S extends StorySummary>(stories: S[], id?: string): S | undefined {
  return stories.find((story) => story.id === id);
}

export function findScenario<S extends StorySummary>(
  story: S,
  id?: string,
): ScenarioOf<S> | undefined {
  return story.scenarios.find((scenario) => scenario.id === id);
}

export function nextScenario<S extends StorySummary>(
  story: S,
  id: string,
): ScenarioOf<S> | undefined {
  const i = story.scenarios.findIndex((scenario) => scenario.id === id);
  return i < 0 ? undefined : story.scenarios[i + 1];
}

export function solvedCount(story: StorySummary, progress: PracticeProgress): number {
  return story.scenarios.filter((scenario) => progress[scenarioKey(story.id, scenario.id)]?.solved)
    .length;
}
