import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'staff', x: 19.5, y: 7.5, kind: 'client' };

export const anyColumn: Scenario = {
  id: 'any-column',
  title: 'The header that did nothing',
  situation:
    "Clicking the “Price” header on the product table does nothing, and no error appears. The header calls `sortBy(list, 'prcie')`, the signature is `sortBy(list: Product[], column: string)`, and the body compares `(a as any)[column]`. A `Product` has `id`, `name`, `price`, `stock` and `sku`.",
  question: 'How do you make a mistake like this fail before it ships?',
  problem: {
    label: 'A misspelt column name compiles and the table stays in its old order',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'column prcie', note: 'Two letters are swapped in the name.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Any text is a valid `string`.' },
      { at: 'app', note: 'Each product gives `undefined` for `prcie`, so no two ever compare as different.', set: { app: 'hot' }, tag: { app: 'no sort' } },
      { from: 'app', to: 'shop', label: 'same order', kind: 'error', note: 'The click appears to be ignored.' },
    ],
  },
  options: [
    {
      id: 'keyof',
      text: 'Type the column as `keyof Product`',
      correct: true,
      why: "`keyof Product` is the list of the property names, taken from the type itself. `'prcie'` is not one of them, so the build fails. A renamed property breaks old calls in the same way.",
      flow: {
        label: 'The column type rejects the misspelling and the corrected header sorts by price',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'keyof Product', note: 'The column may now be `id`, `name`, `price`, `stock` or `sku`.' },
          { from: 'tsc', to: 'dev', label: 'prcie rejected', kind: 'error', note: 'The build points at the header’s call.' },
          { from: 'dev', to: 'tsc', label: 'price', note: 'You correct the name.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The body can now read `a[column]` without the cast.' },
          { from: 'app', to: 'shop', label: 'sorted by price', kind: 'response', note: 'The table changes order when clicked.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'comment',
      text: 'List the valid columns in a comment',
      correct: false,
      why: 'A comment helps the next person see what to pass. The compiler does not read it as a rule, and it goes stale when a property is renamed.',
      flow: {
        label: 'The comment documents the columns while the misspelt call still compiles',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'add a comment', note: 'The signature still says `string`.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Comments play no part in type checking.' },
          { at: 'app', note: 'The header still asks for `prcie`.', tag: { app: 'no sort' } },
          { from: 'app', to: 'shop', label: 'same order', kind: 'error', note: 'The table does not move.' },
        ],
      },
    },
    {
      id: 'return-early',
      text: 'Return the list as is for unknown names',
      correct: false,
      why: 'A run-time check is needed when the name comes from outside, such as a URL. Here it only returns the same unsorted list that staff already see, and the typo still ships.',
      flow: {
        label: 'The early return leaves the table unsorted, just as before',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'add a name check', note: 'The function now tests the column before sorting.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The argument is still any `string`.' },
          { at: 'app', note: '`prcie` is unknown, so the function hands the list straight back.', tag: { app: 'no sort' } },
          { from: 'app', to: 'shop', label: 'same order', kind: 'error', note: 'For staff, nothing has changed.' },
        ],
      },
    },
  ],
  explainSimply:
    'A drinks machine with a keypad accepts any number, even an empty slot. One button per drink leaves no way to ask for something that is not there.',
  costs:
    'Every property becomes an allowed column, including ones that make no sense to sort. A column name from a URL or an API is still plain text and needs a run-time check.',
  lesson: { track: 'typescript', slug: 'keyof-typeof-indexed' },
  bottleneck: 'app',
};
