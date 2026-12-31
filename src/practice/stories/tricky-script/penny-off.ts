import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const pay: FlowNode = { id: 'pay', label: 'payments', sub: '0.10 and 0.20', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const test: FlowNode = { id: 'test', label: 'paid test', sub: 'total 0.30', x: 10, y: 4, w: 5, h: 2, kind: 'pattern' };
const page: FlowNode = { id: 'page', label: 'order', sub: 'status', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const pennyOff: Scenario = {
  id: 'penny-off',
  title: 'Paid in full, still unpaid',
  situation:
    'A EUR 0.30 sticker order was paid in two parts: EUR 0.10 by voucher and EUR 0.20 by card. The page says “unpaid”: the script adds the two payments and tests `paid === total`, and all the amounts are numbers in euros.',
  question: 'What change makes this order, and others like it, show as paid?',
  problem: {
    label: 'The sum of the two payments is a tiny bit more than the stored total, so the test fails',
    w: 24,
    h: 10,
    nodes: [pay, test, page],
    hops: [
      { from: 'pay', to: 'test', label: '0.1 + 0.2', kind: 'data', note: 'Neither amount has an exact form as a binary fraction, so each is stored rounded.' },
      { at: 'test', note: 'The sum comes out as `0.30000000000000004`. The total `0.3` is stored slightly lower.', tag: { test: 'not equal' } },
      { from: 'test', to: 'page', label: 'false', kind: 'error', note: 'The shopper has paid, but the order stays open.', set: { page: 'hot' }, tag: { page: 'unpaid' } },
    ],
  },
  options: [
    {
      id: 'cents',
      text: 'Keep and add the amounts as whole cents',
      correct: true,
      why: 'The payments become 10 and 20, their sum is exactly 30, and `30 === 30` is true. Convert where an amount enters, for example with `Math.round(euros * 100)`, and divide by 100 only to display it.',
      flow: {
        label: 'Whole numbers add exactly, so the order shows as paid',
        w: 24,
        h: 10,
        nodes: [{ ...pay, sub: '10 and 20' }, { ...test, sub: 'total 30' }, { ...page, tone: 'hot' }],
        hops: [
          { from: 'pay', to: 'test', label: '10 + 20', kind: 'data', note: 'Small whole numbers are stored exactly.' },
          { at: 'test', note: 'The sum is 30, the same as the total.', tag: { test: 'equal' } },
          { from: 'test', to: 'page', label: 'true', kind: 'response', note: 'The order is marked paid.', set: { page: 'good' }, tag: { page: 'paid' } },
        ],
      },
    },
    {
      id: 'loose',
      text: 'Compare with `==` in the place of `===`',
      correct: false,
      why: '`==` behaves differently from `===` when the two sides have different types, such as a number and a text. Both sides are numbers here, so it compares the very same values and answers false.',
      flow: {
        label: 'Loose equality compares the same two numbers and still says they differ',
        w: 24,
        h: 10,
        nodes: [pay, test, { ...page, tone: 'hot' }],
        hops: [
          { from: 'pay', to: 'test', label: '0.1 + 0.2', kind: 'data', note: 'The sum is the same as before.' },
          { at: 'test', note: 'There is nothing for `==` to convert.', tag: { test: 'not equal' } },
          { from: 'test', to: 'page', label: 'false', kind: 'error', note: 'The order is still open.', tag: { page: 'unpaid' } },
        ],
      },
    },
    {
      id: 'text',
      text: 'Compare the sum and total as `String` texts',
      correct: false,
      why: 'Comparing texts is right for things such as order codes. `String` writes enough digits to tell two numbers apart, so the texts are `0.30000000000000004` and `0.3`. They differ just as the numbers did.',
      flow: {
        label: 'The two texts keep every digit of the difference, so they do not match',
        w: 24,
        h: 10,
        nodes: [pay, test, { ...page, tone: 'hot' }],
        hops: [
          { from: 'pay', to: 'test', label: 'as text', kind: 'data', note: 'The sum is turned into a long text, with all its extra digits.' },
          { at: 'test', note: 'That text is compared with the short text `0.3`.', tag: { test: 'not equal' } },
          { from: 'test', to: 'page', label: 'false', kind: 'error', note: 'Nothing is gained.', tag: { page: 'unpaid' } },
        ],
      },
    },
  ],
  explainSimply:
    'Write each third of a cake as 0.33, add the three, and you get 0.99 and not a whole cake. Count whole slices instead, and nothing goes missing.',
  costs:
    'The script, the API and the database must agree on the unit, or an amount is wrong by a factor of a hundred. Percentages such as tax still give fractions, so you must decide where to round.',
  lesson: { track: 'generic-cs', slug: 'floating-point' },
  bottleneck: 'page',
};
