import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const seller: FlowNode = { id: 'seller', label: 'seller', x: 0.5, y: 4, w: 4, h: 2, kind: 'client' };
const value: FlowNode = { id: 'value', label: 'variable', sub: 'stock', x: 9, y: 1, w: 5, h: 2, kind: 'cache' };
const check: FlowNode = { id: 'check', label: 'blank check', x: 9, y: 7.5, w: 5, h: 2, kind: 'pattern' };
const page: FlowNode = { id: 'page', label: 'form', sub: 'on the page', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const zeroIsEmpty: Scenario = {
  id: 'zero-is-empty',
  title: 'Sold out, but “not filled in”',
  situation:
    'A seller enters 0 for a sold-out product, and the form answers “Please fill in the stock”. The script tests `stock == \'\'`, where `stock` is the number 0 here, or an empty text when the box was left blank. A blank box must still be refused, and 0 must be saved.',
  question: 'Which test should replace the one in the script?',
  problem: {
    label: 'The loose comparison treats the number 0 like an empty text, so the form refuses it',
    w: 24,
    h: 10.5,
    nodes: [seller, value, check, page],
    hops: [
      { from: 'seller', to: 'value', label: 'types 0', note: 'The script holds the entry as the number 0.', tag: { value: '0' } },
      { from: 'value', to: 'check', label: "0 == ''", kind: 'data', note: 'The two types differ, so `==` turns the empty text into a number first. It becomes 0.' },
      { at: 'check', note: 'Now it compares 0 with 0, and answers true.', tag: { check: 'true' } },
      { from: 'check', to: 'page', label: 'refused', kind: 'error', note: 'The form asks for a value that the seller has already given.', set: { page: 'hot' }, tag: { page: 'fill in stock' } },
    ],
  },
  options: [
    {
      id: 'not',
      text: 'Test with `!stock`',
      correct: false,
      why: '`!` is a short way to catch empty text, `null` and `undefined` in one go. It also counts 0 as false, so `!0` is true. The sold-out product is refused as before.',
      flow: {
        label: 'Not stock is true for the number 0, so the form still refuses it',
        w: 24,
        h: 10.5,
        nodes: [seller, value, check, { ...page, tone: 'hot' }],
        hops: [
          { from: 'value', to: 'check', label: '!0', kind: 'data', note: '0 is one of the values that count as false.', tag: { value: '0' } },
          { at: 'check', note: 'Turning false around gives true.', tag: { check: 'true' } },
          { from: 'check', to: 'page', label: 'refused', kind: 'error', note: 'The same message appears.', tag: { page: 'fill in stock' } },
        ],
      },
    },
    {
      id: 'number',
      text: "Test with `Number(stock) == ''`",
      correct: false,
      why: 'Converting with `Number` is right before doing sums with form input. It cannot help to detect a blank, because it turns an empty text into 0 as well. The test then asks `0 == \'\'`, which is true for both entries.',
      flow: {
        label: 'Converting to a number first still ends in 0 compared with empty text',
        w: 24,
        h: 10.5,
        nodes: [seller, value, check, { ...page, tone: 'hot' }],
        hops: [
          { from: 'value', to: 'check', label: 'Number(0)', kind: 'data', note: '0 is already a number, so nothing changes.', tag: { value: '0' } },
          { at: 'check', note: 'The empty text is again turned into 0, and the two match.', tag: { check: 'true' } },
          { from: 'check', to: 'page', label: 'refused', kind: 'error', note: 'A sold-out product still cannot be saved.', tag: { page: 'fill in stock' } },
        ],
      },
    },
    {
      id: 'strict',
      text: "Test with `stock === ''`",
      correct: true,
      why: '`===` converts nothing: a number is never equal to a text, so 0 passes. An empty text is still equal to an empty text, so a blank box is still refused.',
      flow: {
        label: 'Strict equality keeps the number 0 apart from empty text, so it is saved',
        w: 24,
        h: 10.5,
        nodes: [seller, value, check, { ...page, tone: 'hot' }],
        hops: [
          { from: 'value', to: 'check', label: "0 === ''", kind: 'data', note: 'One side is a number and the other a text.', tag: { value: '0' } },
          { at: 'check', note: 'Different types, so the answer is false at once.', tag: { check: 'false' } },
          { from: 'check', to: 'page', label: 'accepted', kind: 'response', note: 'The product is saved as sold out.', set: { page: 'good' }, tag: { page: 'saved' } },
        ],
      },
    },
  ],
  explainSimply:
    'A clerk treats “none” written on a form like a line left empty, and sends it back. The new rule is to send it back only if nothing at all is written.',
  costs:
    'The test now catches exactly one thing. A box holding only spaces gets through, and `Number` would turn it into 0, so trim the text and check that too. Text such as `ten`, and negative numbers, need their own checks.',
  lesson: { track: 'frontend', slug: 'js-values-types' },
  bottleneck: 'page',
};
