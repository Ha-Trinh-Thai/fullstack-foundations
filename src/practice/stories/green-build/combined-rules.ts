import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'tests', x: 0.5, y: 1, kind: 'worker' };
const code: FlowNode = { id: 'code', label: 'price code', x: 9.5, y: 1, w: 5, kind: 'server' };
const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 7.5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 4.5, kind: 'server' };

export const combinedRules: Scenario = {
  id: 'combined-rules',
  title: 'The shop owes you money',
  situation:
    'A shopper’s total for a €20 bag came to minus €6: the sale took half off, then members got 10% off, then a €15 voucher came off (the voucher is accepted when the goods are worth €15 or more before discounts). Each of the three rules has its own tests, which try it alone, and all of them pass.',
  question: 'The owner says a total must never drop below zero. Which tests would have caught this one?',
  problem: {
    label: 'Each discount passes its own test, but all three together make a negative total',
    w: 24,
    h: 10.5,
    nodes: [tests, code, build, shop],
    hops: [
      { from: 'tests', to: 'code', label: 'one rule each', note: 'Sale, member and voucher are each tried alone.' },
      { from: 'code', to: 'tests', label: 'all right', kind: 'response', note: 'On its own, every rule gives the expected price.' },
      { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'No test ever switches two rules on together.' },
      { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'Shoppers can use all three at once.' },
      { at: 'shop', note: '€20 halves to €10, drops to €9, then loses €15.', set: { shop: 'down' }, tag: { shop: 'total −€6' } },
    ],
  },
  options: [
    {
      id: 'all-mixes',
      text: 'List all mixes in a table and test each one',
      correct: true,
      why: 'Three yes-or-no rules give 2 × 2 × 2 = 8 mixes. Write each as a column, agree the right price for it, and turn it into a test with a real cart, such as one just over the voucher’s €15 minimum. Every mix that joins the voucher to another discount then fails until the total stops at zero.',
      flow: {
        label: 'A table of eight mixes of the three rules exposes the negative total before release',
        w: 24,
        h: 10.5,
        nodes: [tests, code, build, { ...shop, tone: 'hot' }, { id: 'table', label: 'decision table', sub: '8 columns', x: 9.5, y: 5.6, w: 5, kind: 'pattern' }],
        hops: [
          { from: 'table', to: 'tests', label: '8 cases', note: 'Every mix of sale, member and voucher gets a price.' },
          { from: 'tests', to: 'code', label: 'all three, €20', note: 'This column expects €0.' },
          { from: 'code', to: 'tests', label: '−€6', kind: 'error', note: 'The test fails and shows the mix. Sale plus voucher fails as well, at −€5.', set: { code: 'hot' } },
          { at: 'code', note: 'You stop the total at zero, and all 8 pass.', set: { code: 'good' }, tag: { code: 'fixed' } },
          { from: 'tests', to: 'build', label: '8 of 8 pass', kind: 'response', note: 'The cases stay in the suite.', set: { build: 'good' } },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The same bag now costs €0, not less.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'more-per-rule',
      text: 'Add many more cart sizes to each rule’s test',
      correct: false,
      why: 'More sizes can find rounding or limit mistakes inside one rule. Every new test still turns on one rule only, so the clash between rules is never tried.',
      flow: {
        label: 'More cart sizes per rule still never combine the rules',
        w: 24,
        h: 10.5,
        nodes: [tests, code, build, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'tests', to: 'code', label: '60 more carts', note: 'Each rule now sees small and large carts.' },
          { from: 'code', to: 'tests', label: 'all right', kind: 'response', note: 'One rule at a time, the sums are fine.', tag: { tests: 'no mixes' } },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'Sixty more tests, none with two rules.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'All three discounts still stack below zero.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'random-alone',
      text: 'Test each rule alone with 1,000 random prices',
      correct: false,
      why: 'Random prices can turn up odd amounts nobody thought of within a rule. Here each run still has a single rule switched on, so no number of prices reaches the mix that failed.',
      flow: {
        label: 'Random prices with one rule at a time miss the combination',
        w: 24,
        h: 10.5,
        nodes: [tests, code, build, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'tests', to: 'code', label: '1,000 prices', note: 'Cheap and dear carts are picked by chance.' },
          { at: 'code', note: 'In every run, two of the three rules are switched off.', tag: { code: 'one rule only' } },
          { from: 'code', to: 'tests', label: 'none negative', kind: 'response', note: 'Alone, the voucher is only accepted from €15, so it cannot go below zero.' },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'Thousands of runs, no combination.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The negative total is still possible.', set: { shop: 'down' } },
        ],
      },
    },
  ],
  explainSimply:
    'Three medicines can each be safe alone and still be a bad idea together. A pharmacist does not only test them one by one. They write down every pairing and the full set, and check each.',
  costs:
    'The owner must decide the right price for every column, including the order the discounts apply in. The table doubles with each new yes-or-no rule, so 5 rules make 32 columns. It also does not test the edges of amounts.',
  lesson: { track: 'testing', slug: 'decision-tables-state' },
  bottleneck: 'shop',
};
