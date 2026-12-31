import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const build: FlowNode = { id: 'build', label: 'build', sub: 'limit 25 min', x: 0.5, y: 0.5, kind: 'worker' };
const tests: FlowNode = { id: 'tests', label: 'tests A and B', x: 0.5, y: 6, w: 5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 10, y: 6, w: 4.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'database', x: 19, y: 6, w: 4.5, kind: 'db' };

export const sharedCustomer: Scenario = {
  id: 'shared-customer',
  title: 'Fine alone, broken together',
  situation:
    'The suite has 120 browser tests of about 40 seconds each, all signed in as `ana@shop.test`, and each one empties her cart before it starts. Each passes alone, but with 4 running side by side some find items they never added, or lose their own. That run takes 20 minutes, and the build is stopped after 25.',
  question: 'How do you make the suite pass reliably and still finish in time?',
  problem: {
    label: 'Two tests change the same customer cart at the same time and one sees the other item',
    w: 24,
    h: 10,
    nodes: [build, tests, shop, db],
    hops: [
      { from: 'tests', to: 'shop', label: 'A adds a Mug', note: 'Test A expects one item in the cart.' },
      { from: 'tests', to: 'shop', label: 'B adds a Cap', note: 'At the same moment, test B uses the same sign-in.' },
      { from: 'shop', to: 'db', label: 'one cart', kind: 'data', note: 'Both items land in Ana’s single cart.', set: { db: 'hot' }, tag: { db: '2 items' } },
      { from: 'shop', to: 'tests', label: 'A sees 2 items', kind: 'error', note: 'Which test fails depends on timing.', set: { tests: 'down' } },
      { from: 'tests', to: 'build', label: 'red', kind: 'error', note: 'The code is fine; the tests are in each other’s way.', set: { build: 'down' } },
    ],
  },
  options: [
    {
      id: 'one-at-a-time',
      text: 'Run the tests one at a time, in a fixed order',
      correct: false,
      why: 'This really does stop the collisions, since each test empties the cart before it starts, and it is fine for a small suite. Here 120 tests of 40 seconds take 80 minutes one after another, and the build is stopped at 25.',
      flow: {
        label: 'Running tests one after another avoids the collisions but exceeds the time limit',
        w: 24,
        h: 10,
        nodes: [build, { ...tests, tone: 'hot' }, shop, db],
        hops: [
          { from: 'tests', to: 'shop', label: 'A, alone', note: 'A runs while B waits. The cart is its own for now.' },
          { from: 'shop', to: 'tests', label: 'A passes', kind: 'response', note: 'No collision.' },
          { from: 'tests', to: 'shop', label: 'then B', note: 'B empties the cart and runs next.' },
          { at: 'build', note: '80 minutes of tests do not fit in 25, so the run is cut off.', set: { build: 'down', tests: 'hot' }, tag: { build: 'stopped at 25' } },
        ],
      },
    },
    {
      id: 'retry-failed',
      text: 'Retry each failed test up to three times',
      correct: false,
      why: 'A retry can get past a rare, unrelated hiccup, and it is worth recording when it does. The retried test still shares the cart with whatever else is running, so it passes only by luck, and every retry adds time.',
      flow: {
        label: 'Retried tests collide again on the same shared cart',
        w: 24,
        h: 10,
        nodes: [build, { ...tests, tone: 'hot' }, shop, db],
        hops: [
          { from: 'shop', to: 'tests', label: 'A sees 2 items', kind: 'error', note: 'Test A fails.' },
          { from: 'tests', to: 'shop', label: 'retry A', note: 'Other tests are still using Ana’s cart.' },
          { from: 'shop', to: 'db', label: 'same cart', kind: 'data', note: 'Nothing about the data has changed.', set: { db: 'hot' }, tag: { db: 'still shared' } },
          { from: 'shop', to: 'tests', label: 'cart emptied', kind: 'error', note: 'Another test cleared the cart halfway through the retry.' },
          { from: 'tests', to: 'build', label: 'red or slow', kind: 'error', note: 'A green run now means the timing was lucky.', set: { build: 'down' } },
        ],
      },
    },
    {
      id: 'own-data',
      text: 'Let each test create the data it uses',
      correct: true,
      why: 'Each test makes a new customer through the API, with a random part in the email, and signs in as that customer. No two tests share a cart, so they can still run side by side and in any order.',
      flow: {
        label: 'Each test creates its own customer, so the carts stay apart and the run stays at about twenty minutes',
        w: 24,
        h: 10,
        nodes: [build, { ...tests, tone: 'hot' }, shop, db],
        hops: [
          { from: 'tests', to: 'shop', label: 'two new customers', note: 'A and B each create one, with a unique email.' },
          { from: 'shop', to: 'db', label: 'two carts', kind: 'data', note: 'Each customer has a cart of their own.', set: { db: 'good' }, tag: { db: 'apart' } },
          { from: 'shop', to: 'tests', label: '1 item each', kind: 'response', note: 'Neither can see the other’s items.', set: { tests: 'good' } },
          { from: 'tests', to: 'build', label: 'green, ~20 min', kind: 'response', note: 'Still 4 side by side, so the time barely changes.', set: { build: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'Four cooks share one shopping list, and each crosses things off and adds things while the others are reading it. Give every cook a list of their own and they can all work at once.',
  costs:
    'Each test needs setup code, and the test database fills with customers, so throw it away after each run or delete what each test made. Anything else the tests change, such as stock or a one-use code, must be separated the same way.',
  lesson: { track: 'testing', slug: 'page-objects-data' },
  bottleneck: 'tests',
};
