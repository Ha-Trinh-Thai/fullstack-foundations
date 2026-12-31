import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'developer', x: 0.5, y: 1, kind: 'client' };
const build: FlowNode = { id: 'build', label: 'build', x: 9.5, y: 1, w: 5, kind: 'worker' };
const tests: FlowNode = { id: 'tests', label: 'browser tests', x: 18.5, y: 1, w: 5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 5, kind: 'server' };

export const slowSuite: Scenario = {
  id: 'slow-suite',
  title: 'Nobody waits for the build',
  situation:
    'The suite has grown to 300 browser tests and takes 50 minutes, so the old 25-minute limit was lifted, and it already runs as many side by side as the build machine can take. Most of them try stock, refund and order rules by clicking through pages. The 30 slowest, which include every checkout journey, take 2 minutes each, the rest about half a minute, and people now merge without waiting.',
  question: 'How do you get a result people will wait for, and keep as much of the protection as you can?',
  problem: {
    label: 'A fifty minute browser suite is skipped, and a broken change reaches the shop',
    w: 24,
    h: 10.5,
    nodes: [dev, build, tests, shop],
    hops: [
      { from: 'dev', to: 'build', label: 'push', note: 'A developer proposes a small change.' },
      { from: 'build', to: 'tests', label: '300 tests', note: 'Most rules are tried through a real browser.' },
      { at: 'tests', note: 'The result will arrive in 50 minutes.', set: { build: 'hot' }, tag: { build: '50 min' } },
      { from: 'dev', to: 'shop', label: 'merge anyway', kind: 'event', note: 'The developer does not wait.' },
      { at: 'shop', note: 'The change breaks refunds, and the result comes too late to stop it.', set: { shop: 'down' } },
    ],
  },
  options: [
    {
      id: 'mostly-below',
      text: 'Move rules to unit and API tests, keep key journeys',
      correct: true,
      why: 'A rule such as a refund limit can be tried directly in a unit or API test in a fraction of a second. Keep about 10 browser journeys that must never break, such as sign in, add to cart and pay. The build can then answer in minutes on every change. Splitting the 300 tests over more build machines would also shorten the run, but you pay for each machine and still test simple rules in the slowest, most fragile way.',
      flow: {
        label: 'Rules are checked by fast unit and API tests, a few journeys stay in the browser and the result arrives in minutes',
        w: 24,
        h: 10.5,
        nodes: [dev, { ...build, tone: 'hot' }, tests, shop, { id: 'fast', label: 'unit and API tests', x: 9.5, y: 5.6, w: 5, kind: 'pattern' }],
        hops: [
          { from: 'dev', to: 'build', label: 'push', note: 'The same small change as before.' },
          { from: 'build', to: 'fast', label: 'the rules', note: 'Stock, refunds and order states are checked without a browser.' },
          { from: 'build', to: 'tests', label: '10 journeys', note: 'The browser still proves that the parts work together on screen.' },
          { from: 'build', to: 'dev', label: 'result in ~5 min', kind: 'response', note: 'Short enough that people wait for it.', set: { build: 'good' } },
          { from: 'build', to: 'shop', label: 'merge when green', kind: 'response', note: 'A broken rule or checkout is now stopped before it merges.' },
        ],
      },
    },
    {
      id: 'nightly-only',
      text: 'Run the whole browser suite just once a day, at night',
      correct: false,
      why: 'A nightly run suits heavy, rare checks, such as trying many browsers. As the only run of these tests, it lets every change merge unchecked, and a failure next morning could come from any of the day’s merges.',
      flow: {
        label: 'Changes merge all day without browser checks and a failure appears the next morning',
        w: 24,
        h: 10.5,
        nodes: [dev, { ...build, tone: 'hot' }, tests, shop],
        hops: [
          { from: 'dev', to: 'build', label: 'push', note: 'The build is quick now, because it skips the browser tests.' },
          { from: 'dev', to: 'shop', label: '12 merges', kind: 'event', note: 'A day of changes goes out, none of them tried in a browser.' },
          { at: 'shop', note: 'One of them broke refunds.', set: { shop: 'down' } },
          { from: 'build', to: 'tests', label: 'run at 2 am', note: 'The tests finally run, after the damage.' },
          { from: 'tests', to: 'build', label: 'red: which one?', kind: 'error', note: 'Someone must search 12 changes for the cause.', set: { build: 'down' } },
        ],
      },
    },
    {
      id: 'delete-slowest',
      text: 'Delete the 30 slowest browser tests from the suite',
      correct: false,
      why: 'Deleting a test that repeats another, or that nobody trusts, is sensible. These 30 include every checkout journey, and the other 270 still take about 35 minutes.',
      flow: {
        label: 'Deleting the slowest tests removes the checkout checks and leaves a long run',
        w: 24,
        h: 10.5,
        nodes: [dev, { ...build, tone: 'hot' }, tests, shop],
        hops: [
          { from: 'build', to: 'tests', label: '270 tests', note: 'The checkout journeys are gone.', tag: { tests: 'no checkout' } },
          { at: 'tests', note: 'The run still takes about 35 minutes.', tag: { build: '35 min' } },
          { from: 'dev', to: 'shop', label: 'merge anyway', kind: 'event', note: 'That is still too long to wait.' },
          { at: 'shop', note: 'A change breaks paying, and no test is left that tries it.', set: { shop: 'down' }, tag: { shop: 'cannot pay' } },
        ],
      },
    },
  ],
  explainSimply:
    'A bakery does not bake a whole wedding cake to find out whether the sugar is sweet. It tastes the ingredients one by one, which is quick, and bakes a few complete cakes to be sure they come together.',
  costs:
    'Moving the tests takes weeks, so do it area by area and remove a browser test only after its replacement exists. You lose some protection: a unit or API test will not notice a hidden button or a page that shows the wrong value, outside the journeys you kept.',
  lesson: { track: 'testing', slug: 'what-to-automate' },
  bottleneck: 'build',
};
