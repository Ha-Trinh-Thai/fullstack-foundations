import type { PracticeProgress } from './practice-progress';
import type { Scenario, Story } from './types';

/** The key a scenario's progress is saved under. */
export const scenarioKey = (storyId: string, scenarioId: string) => `${storyId}/${scenarioId}`;

export function findStory(stories: Story[], id?: string): Story | undefined {
  return stories.find((story) => story.id === id);
}

export function findScenario(story: Story, id?: string): Scenario | undefined {
  return story.scenarios.find((scenario) => scenario.id === id);
}

export function nextScenario(story: Story, id: string): Scenario | undefined {
  const i = story.scenarios.findIndex((scenario) => scenario.id === id);
  return i < 0 ? undefined : story.scenarios[i + 1];
}

export function solvedCount(story: Story, progress: PracticeProgress): number {
  return story.scenarios.filter((scenario) => progress[scenarioKey(story.id, scenario.id)]?.solved)
    .length;
}
