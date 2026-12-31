import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API', sub: 'one order', x: 0.5, y: 4, w: 5, h: 2, kind: 'server' };
const fn: FlowNode = { id: 'fn', label: 'note line', sub: 'function', x: 10, y: 4, w: 5, h: 2, kind: 'pattern' };
const page: FlowNode = { id: 'page', label: 'page', sub: 'order', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const emptyNote: Scenario = {
  id: 'empty-note',
  title: 'A note that says “null”',
  situation:
    'The order page calls `noteLine(order)`, written as `function noteLine({ note = \'No note\' }) { return \'Note: \' + note; }`. When the buyer wrote nothing, the page reads “Note: null” and not “Note: No note”. The API always includes the field, and sends `"note": null` in that case.',
  question: 'How should the function handle such an order?',
  problem: {
    label: 'The field arrives as null, so the default is not used and the word null is printed',
    w: 24,
    h: 10,
    nodes: [api, fn, page],
    hops: [
      { from: 'api', to: 'fn', label: 'note: null', kind: 'data', note: 'The field is there, and its value is `null`.' },
      { at: 'fn', note: 'A default in the pattern is used only for `undefined`. `null` counts as a real value.', tag: { fn: 'no default' } },
      { from: 'fn', to: 'page', label: 'Note: null', kind: 'error', note: 'The `null` is joined to the text.', set: { page: 'hot' }, tag: { page: 'null shown' } },
    ],
  },
  options: [
    {
      id: 'coalesce',
      text: 'Unpack it plain, then fill in with `??`',
      correct: true,
      why: 'Use `{ note }` as the pattern and return `\'Note: \' + (note ?? \'No note\')`. `??` takes the right side for both `null` and `undefined`. An empty text is neither, so it would still be shown as empty.',
      flow: {
        label: 'The missing value is filled in after unpacking, so the page reads No note',
        w: 24,
        h: 10,
        nodes: [api, fn, { ...page, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'fn', label: 'note: null', kind: 'data', note: 'The same order arrives.' },
          { at: 'fn', note: 'The left side is `null`, so the fallback text is chosen.', tag: { fn: 'fallback' } },
          { from: 'fn', to: 'page', label: 'No note', kind: 'response', note: 'A missing field would read the same way.', set: { page: 'good' }, tag: { page: 'No note' } },
        ],
      },
    },
    {
      id: 'whole-default',
      text: 'Add `= {}` as a default for the whole order',
      correct: false,
      why: 'That default helps when the function may be called with no order at all. Here the order does arrive, and the trouble is one field inside it. This default too applies only to `undefined`.',
      flow: {
        label: 'A default for the whole order is never needed here, so null is still printed',
        w: 24,
        h: 10,
        nodes: [api, fn, { ...page, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'fn', label: 'note: null', kind: 'data', note: 'An order is passed in, so `{}` is not used.' },
          { at: 'fn', note: 'Inside it, `note` is still `null`.', tag: { fn: 'no default' } },
          { from: 'fn', to: 'page', label: 'Note: null', kind: 'error', note: 'The page reads as before.', tag: { page: 'null shown' } },
        ],
      },
    },
    {
      id: 'has-field',
      text: 'Test `\'note\' in order` before using it',
      correct: false,
      why: '`in` tells you whether an object has a property, which helps when a field is sometimes left out. This API always sends it, so the test is true and the script then takes the `null`.',
      flow: {
        label: 'The field exists, so the test passes and null is printed',
        w: 24,
        h: 10,
        nodes: [api, fn, { ...page, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'fn', label: 'note: null', kind: 'data', note: 'The function looks for the field first.' },
          { at: 'fn', note: 'The field is found, whatever its value.', tag: { fn: 'found' } },
          { from: 'fn', to: 'page', label: 'Note: null', kind: 'error', note: 'So the `null` goes to the page.', tag: { page: 'null shown' } },
        ],
      },
    },
  ],
  explainSimply:
    'Your rule says “if the form has no comment line, write none”. This form has the line, with a mark meaning nothing. The rule must cover the mark as well as the missing line.',
  costs:
    'The fallback now sits away from the pattern, so it is easier to forget for the next field. The other choice is to agree that the API leaves the field out, which changes the API for every client.',
  lesson: { track: 'frontend', slug: 'iterables-destructuring' },
  bottleneck: 'page',
};
