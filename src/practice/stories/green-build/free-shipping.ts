import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'tests', x: 0.5, y: 1, kind: 'worker' };
const code: FlowNode = { id: 'code', label: 'shipping rule', sub: 'works in cents', x: 9.5, y: 1, w: 5, kind: 'server' };
const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 7.5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 4.5, kind: 'server' };

export const freeShipping: Scenario = {
  id: 'free-shipping',
  title: 'Fifty euros, exactly',
  situation:
    'The shop promises free shipping from 50 euros, so 50.00 counts. A shopper with a cart of exactly 50.00 was charged for shipping. The tests try carts of 20 and 80 euros, and both pass.',
  question:
    'You will correct the rule. Which tests would have caught this, and will catch it if it comes back?',
  problem: {
    label: 'Tests at twenty and eighty euros pass while a cart of exactly fifty euros is charged shipping',
    w: 24,
    h: 10.5,
    nodes: [tests, code, build, shop],
    hops: [
      { from: 'tests', to: 'code', label: '€20 and €80', note: 'One cart well under 50 euros, one well over.' },
      { from: 'code', to: 'tests', label: 'both right', kind: 'response', note: 'Far from 50, a slightly wrong comparison gives the same answers.' },
      { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'The build sees nothing wrong.' },
      { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The rule goes live.' },
      { at: 'shop', note: 'A cart of exactly €50.00 is charged for shipping.', set: { shop: 'down' }, tag: { shop: '€50.00 pays' } },
    ],
  },
  options: [
    {
      id: 'random-amounts',
      text: 'Test 100 more cart amounts, picked at random',
      correct: false,
      why: 'Random inputs can turn up surprises nobody thought of. But there are 10,000 amounts in cents up to 100 euros, so 100 random picks have only about 1 chance in 100 of landing on exactly 50.00. Picked afresh for every build, they might hit it one day, and that would look like a flaky test.',
      flow: {
        label: 'A hundred random amounts miss the exact amount of fifty euros',
        w: 24,
        h: 10.5,
        nodes: [tests, code, build, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'tests', to: 'code', label: '100 amounts', note: 'Carts such as €12.37 and €74.10 are tried.' },
          { from: 'code', to: 'tests', label: 'all right', kind: 'response', note: 'None of them happens to be exactly €50.00.', tag: { tests: '€50.00 missed' } },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'More tests, same result.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'A cart of €50.00 still pays.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'around-the-limit',
      text: 'Test just below, exactly on and just above 50',
      correct: true,
      why: 'In cents these are 4999, 5000 and 5001. The rule says “from 50”, so 4999 pays while 5000 and 5001 ship free. The 5000 test fails on `>` and passes on `>=`, and 4999 catches a limit set too low. For a plain limit those two do the work; 5001 is a cheap extra for rarer mistakes right beside it.',
      flow: {
        label: 'Tests beside and on the limit catch the faulty comparison, and the fixed rule ships',
        w: 24,
        h: 10.5,
        nodes: [tests, code, build, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'tests', to: 'code', label: '4999, 5000, 5001', note: 'One cent under, the limit itself, one cent over.' },
          { from: 'code', to: 'tests', label: '5000 pays', kind: 'error', note: 'The middle test fails and points straight at the fault.', set: { code: 'hot' } },
          { at: 'code', note: 'You change `>` to `>=`.', set: { code: 'good' }, tag: { code: 'fixed' } },
          { from: 'tests', to: 'build', label: 'all three pass', kind: 'response', note: 'They stay in the suite and guard the edge.', set: { build: 'good' } },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'A cart of €50.00 now ships free.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'huge-order',
      text: 'Test one very large order, such as 2,000 euros',
      correct: false,
      why: 'A huge order is worth a try for overflowing fields or odd formatting. It sits far above 50 euros, so `>` and `>=` give the same answer and the fault stays hidden.',
      flow: {
        label: 'A very large order is far from the limit and passes with the faulty rule',
        w: 24,
        h: 10.5,
        nodes: [tests, code, build, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'tests', to: 'code', label: '€2,000', note: 'An extreme cart is added to the tests.' },
          { from: 'code', to: 'tests', label: 'ships free', kind: 'response', note: 'Correct, and it would be correct with either comparison.' },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'The test tells you nothing about the edge at 50.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'A cart of €50.00 still pays.', set: { shop: 'down' } },
        ],
      },
    },
  ],
  explainSimply:
    'A ride says you must be at least 120 cm tall. Trying it with a very small child and a tall adult tells you little. Try children of 119, 120 and 121 cm and you learn whether the gatekeeper has the rule right.',
  costs:
    'Someone must first state the rule exactly: is 50.00 included, and is it measured before or after a discount? The tests only hold the code to that answer, and they check this function, not the banner or the total shown on the page.',
  lesson: { track: 'testing', slug: 'equivalence-boundaries' },
  bottleneck: 'shop',
};
