import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 4, kind: 'worker' };
const tests: FlowNode = { id: 'tests', label: 'browser test', sub: 'My orders', x: 9.5, y: 4, w: 5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', sub: 'order list', x: 19, y: 4, w: 4.5, kind: 'client' };

export const flakyTest: Scenario = {
  id: 'flaky-test',
  title: 'Red one time in ten',
  situation:
    'A browser test places an order, opens “My orders”, pauses 2 seconds and reads the list once. It fails about 1 run in 10 with no code change, and in those runs the new order turns up just after the read. The list usually loads in about 1 second, but on a busy build machine it has taken as long as 7.',
  question: 'The team has stopped believing red builds. How do you fix this test?',
  problem: {
    label: 'The test reads the order list after two seconds, sometimes before the new order has loaded',
    w: 24,
    h: 10,
    nodes: [build, tests, shop],
    hops: [
      { from: 'tests', to: 'shop', label: 'place order', note: 'The test buys a Mug and opens the order list.' },
      { at: 'shop', note: 'The list takes about 1 second on a quiet machine, and much longer on a busy one.', tag: { shop: 'still loading' } },
      { from: 'shop', to: 'tests', label: 'old list at 2 s', kind: 'error', note: 'The pause ends and the test reads once. The new order is not there yet.', set: { tests: 'hot' } },
      { from: 'tests', to: 'build', label: 'red, 1 in 10', kind: 'error', note: 'Same code, different result, so red stops meaning anything.', set: { build: 'down' } },
    ],
  },
  options: [
    {
      id: 'wait-for-order',
      text: 'Wait until the new order shows, for up to 10 seconds',
      correct: true,
      why: 'An assertion such as `expect(newOrder).toBeVisible()`, with a 10-second limit, keeps looking and moves on the moment the order appears. A fast run stays fast and a slow one still passes. An order that never appears fails the test, as it should.',
      flow: {
        label: 'The test keeps looking for the new order and passes as soon as it appears',
        w: 24,
        h: 10,
        nodes: [build, { ...tests, tone: 'hot' }, shop],
        hops: [
          { from: 'tests', to: 'shop', label: 'place order', note: 'The same steps as before, without the pause.' },
          { from: 'tests', to: 'shop', label: 'is it there yet?', note: 'The test looks for this order again and again, up to 10 seconds.' },
          { from: 'shop', to: 'tests', label: 'new order', kind: 'response', note: 'It passes at 1 second or at 7, whenever the order arrives.', set: { tests: 'good' }, tag: { tests: 'passes' } },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'A red result from this test now deserves a look.', set: { build: 'good' } },
        ],
      },
    },
    {
      id: 'longer-pause',
      text: 'Make the fixed pause much longer: 5 seconds instead of 2',
      correct: false,
      why: 'A longer pause does make this failure rarer, and it is a one-line change. But every run now waits 5 seconds, even when the list is ready after 1, and a 7-second load still fails.',
      flow: {
        label: 'A five second pause slows every run and still misses a seven second load',
        w: 24,
        h: 10,
        nodes: [build, { ...tests, tone: 'hot' }, shop],
        hops: [
          { from: 'tests', to: 'shop', label: 'place order', note: 'The test now sleeps for 5 seconds before it reads.' },
          { at: 'tests', note: 'On most runs the list was ready after 1 second. The other 4 are wasted.', tag: { tests: '4 s wasted' } },
          { from: 'shop', to: 'tests', label: 'old list at 5 s', kind: 'error', note: 'On a very busy machine the list takes 7 seconds, and the guess is wrong again.' },
          { from: 'tests', to: 'build', label: 'still red at times', kind: 'error', note: 'Rarer, slower and still not certain.', set: { build: 'down' } },
        ],
      },
    },
    {
      id: 'rerun-until-green',
      text: 'Run a failed test again and again until it passes',
      correct: false,
      why: 'One or two retries, with each flaky result recorded and followed up, can stop a rare hiccup from blocking a release. Retrying without end turns any fault that happens only sometimes into a green build, including a real one in the shop.',
      flow: {
        label: 'Endless reruns turn the build green and also hide a real fault in the shop',
        w: 24,
        h: 10,
        nodes: [build, { ...tests, tone: 'hot' }, shop],
        hops: [
          { from: 'shop', to: 'tests', label: 'old list at 2 s', kind: 'error', note: 'The first try fails as before.' },
          { from: 'tests', to: 'shop', label: 'try again', note: 'The test runs again, as often as it takes.' },
          { at: 'shop', note: 'A new bug now loses every second order.', set: { shop: 'hot' }, tag: { shop: 'real bug' } },
          { from: 'shop', to: 'tests', label: 'passes on try 2', kind: 'response', note: 'One lucky try is enough, so the bug looks like the usual flakiness.' },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'The build is green while shoppers lose orders.', tag: { tests: 'hides faults' } },
        ],
      },
    },
  ],
  explainSimply:
    'You are waiting for a parcel. Looking out of the window once, after exactly two minutes, can miss it. Staying by the window until it comes, and giving up only after a sensible while, does not.',
  costs:
    'When the order truly never appears, the test takes the full 10 seconds to say so. A list that takes 7 seconds now passes, so watch page speed separately. This also fixes only this cause: tests that share data can still fail at random.',
  lesson: { track: 'testing', slug: 'locators-flakiness' },
  bottleneck: 'tests',
};
