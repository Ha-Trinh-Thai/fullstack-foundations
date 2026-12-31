import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'developer', x: 0.5, y: 1, kind: 'client' };
const build: FlowNode = { id: 'build', label: 'build', x: 9.5, y: 1, w: 5, kind: 'worker' };
const main: FlowNode = { id: 'main', label: 'main branch', x: 9.5, y: 7.5, w: 5, kind: 'plain' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 5, kind: 'server' };

export const ignoredRed: Scenario = {
  id: 'ignored-red',
  title: 'Red, and merged anyway',
  situation:
    'On Friday a change that broke the basket went into the main branch and then live. The build had run its tests and shown red before the merge, the failure was a real one, and the developer, in a hurry, pressed the merge button all the same.',
  question: 'How do you stop a change that fails its tests from reaching the main branch again?',
  problem: {
    label: 'The build turns red, the merge button still works and the broken change goes live',
    w: 24,
    h: 10.5,
    nodes: [dev, build, main, shop],
    hops: [
      { from: 'dev', to: 'build', label: 'pull request', note: 'A developer proposes a change.' },
      { from: 'build', to: 'dev', label: 'red', kind: 'error', note: 'A basket test fails, correctly.', set: { build: 'hot' } },
      { at: 'main', note: 'The red mark is only advice: the merge button still works.', tag: { main: 'merge allowed' } },
      { from: 'dev', to: 'main', label: 'merge', kind: 'event', note: 'The developer is sure it is nothing.', set: { main: 'hot' } },
      { from: 'main', to: 'shop', label: 'release', kind: 'event', note: 'The broken basket goes live.', set: { shop: 'down' }, tag: { shop: 'basket broken' } },
    ],
  },
  options: [
    {
      id: 'chat-alert',
      text: 'Send every failed run to the team chat',
      correct: false,
      why: 'A message helps when failures go unseen, such as in a nightly run. This developer saw the red mark. A message informs people, but the merge button keeps working.',
      flow: {
        label: 'A chat message reports the failure and the change is merged regardless',
        w: 24,
        h: 10.5,
        nodes: [dev, build, main, { ...shop, tone: 'hot' }, { id: 'chat', label: 'team chat', x: 18.5, y: 1, w: 5, kind: 'external' }],
        hops: [
          { from: 'dev', to: 'build', label: 'pull request', note: 'Another faulty change is proposed.' },
          { from: 'build', to: 'chat', label: 'tests failed', kind: 'event', note: 'The channel now announces each red run.' },
          { at: 'chat', note: 'On a busy Friday, the message scrolls past.', tag: { chat: 'unread' } },
          { from: 'dev', to: 'main', label: 'merge', kind: 'event', note: 'Nothing prevents it.', set: { main: 'hot' } },
          { from: 'main', to: 'shop', label: 'release', kind: 'event', note: 'The fault reaches shoppers.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'second-run',
      text: 'Run a failed build a second time to confirm',
      correct: false,
      why: 'A second run can show that a failure is random, which is worth recording. This failure was real, so it would only say red twice, and a red mark does not block anything yet.',
      flow: {
        label: 'Running the failed build again gives red again and the change is still merged',
        w: 24,
        h: 10.5,
        nodes: [dev, build, main, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'build', label: 'pull request', note: 'A change with a real fault arrives.' },
          { from: 'build', to: 'dev', label: 'red', kind: 'error', note: 'The first run fails.', set: { build: 'hot' } },
          { from: 'build', to: 'dev', label: 'red again', kind: 'error', note: 'The rerun agrees, several minutes later.' },
          { from: 'dev', to: 'main', label: 'merge', kind: 'event', note: 'Two red marks are advice too.', set: { main: 'hot' } },
          { from: 'main', to: 'shop', label: 'release', kind: 'event', note: 'Shoppers get the broken page.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'required-check',
      text: 'Make the test run a required check',
      correct: true,
      why: 'In the repository’s branch protection settings, mark the test jobs as required for `main`. The merge button then stays disabled until the run is green, so nobody has to remember to look. It protects only what the tests actually check.',
      flow: {
        label: 'The merge stays blocked while the tests are red and opens once a fix turns them green',
        w: 24,
        h: 10.5,
        nodes: [dev, build, main, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'build', label: 'pull request', note: 'The same kind of faulty change arrives.' },
          { from: 'build', to: 'dev', label: 'red', kind: 'error', note: 'The basket test fails as before.', set: { build: 'hot' } },
          { at: 'main', note: 'The merge button is disabled.', tag: { main: 'blocked' } },
          { from: 'dev', to: 'build', label: 'push a fix', note: 'The only way forward is to repair it.' },
          { from: 'build', to: 'main', label: 'green: merge', kind: 'response', note: 'The merge opens once the run passes.', set: { build: 'good', main: 'good' }, tag: { main: 'allowed' } },
          { from: 'main', to: 'shop', label: 'release', kind: 'event', note: 'A working basket goes live.', set: { shop: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'A sign saying “please do not drive in” is easy to ignore when you are late. A barrier that lifts only when your ticket is valid is not. The rule is the same, but now nobody can forget it or skip it in a hurry.',
  costs:
    'A broken or flaky test now stops everyone’s merges, so fix such tests quickly, and keep the run short enough to wait for. Someone with admin rights may still be able to get past the rule, depending on the settings.',
  lesson: { track: 'testing', slug: 'tests-in-ci' },
  bottleneck: 'shop',
};
