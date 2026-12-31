import { fixtureStories } from '../test/fixtureStories';
import { findScenario, findStory, nextScenario, scenarioKey, solvedCount } from './lookup';

const demo = fixtureStories[0];

test('scenarioKey joins the story and scenario ids', () => {
  expect(scenarioKey('sale-day', 'slow-orders')).toBe('sale-day/slow-orders');
});

test('findStory and findScenario find by id', () => {
  expect(findStory(fixtureStories, 'demo')).toBe(demo);
  expect(findScenario(demo, 'two')).toBe(demo.scenarios[1]);
});

test('unknown or missing ids give undefined', () => {
  expect(findStory(fixtureStories, 'nope')).toBeUndefined();
  expect(findStory(fixtureStories)).toBeUndefined();
  expect(findScenario(demo, 'nope')).toBeUndefined();
  expect(findScenario(demo)).toBeUndefined();
  expect(nextScenario(demo, 'nope')).toBeUndefined();
});

test('nextScenario follows the story order and ends at the last one', () => {
  expect(nextScenario(demo, 'one')).toBe(demo.scenarios[1]);
  expect(nextScenario(demo, 'two')).toBeUndefined();
});

test('solvedCount counts only solved scenarios of this story', () => {
  expect(solvedCount(demo, {})).toBe(0);
  expect(
    solvedCount(demo, {
      'demo/one': { solved: true, tried: [] },
      'demo/two': { solved: false, tried: ['wrong-a'] },
      'other/two': { solved: true, tried: [] },
    }),
  ).toBe(1);
});
