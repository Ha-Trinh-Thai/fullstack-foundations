import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'new customer', x: 19.5, y: 7.5, kind: 'client' };

export const firstOfNone: Scenario = {
  id: 'first-of-none',
  title: 'The first order that was not there',
  situation:
    "A new customer opens “My orders” and the page crashes with `Cannot read properties of undefined (reading 'id')`. The page calls `loadOrders()`, typed `Promise<Order[]>`, and reads `orders[0].id` to show the latest order, but this customer’s list is empty. The `tsconfig` already turns `strict` on.",
  question: 'What do you change so the compiler points at reads like this one?',
  problem: {
    label: 'An empty order list is read at position zero and the page crashes',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'orders[0].id', note: 'The code assumes there is a first order.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The compiler types `orders[0]` as an `Order`, even with `strict` on.' },
      { from: 'api', to: 'app', label: 'empty list', kind: 'data', note: 'A new customer has no orders yet.' },
      { at: 'app', note: '`orders[0]` is `undefined`, and reading `id` from it throws.', set: { app: 'down' }, tag: { app: 'TypeError' } },
      { from: 'app', to: 'shop', label: 'white page', kind: 'error', note: 'The customer’s first visit to the page fails.' },
    ],
  },
  options: [
    {
      id: 'exact-optional',
      text: 'Also turn on `exactOptionalPropertyTypes`',
      correct: false,
      why: 'This extra flag is worth having when “field left out” and “field set to `undefined`” mean different things. It is about optional properties. It does not change the type of an item read by its position.',
      flow: {
        label: 'The optional-property flag does not affect the list read, so the page still crashes',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'add the flag', note: 'The setting is about fields marked with `?`.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: '`orders[0]` is still typed as an `Order`.' },
          { from: 'api', to: 'app', label: 'empty list', kind: 'data', note: 'The same new customer arrives.' },
          { from: 'app', to: 'shop', label: 'white page', kind: 'error', note: 'The same read throws.', tag: { app: 'TypeError' } },
        ],
      },
    },
    {
      id: 'unchecked-index',
      text: 'Turn on `noUncheckedIndexedAccess`',
      correct: true,
      why: 'With this flag, `orders[0]` has the type `Order | undefined`, so the build fails until you handle the missing case. `strict` does not include it. The flag only reports; the `if` you then write is what stops the crash.',
      flow: {
        label: 'The flag marks the read as possibly undefined, and a check shows an empty message',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'add the flag', note: 'Every read by position now admits that nothing may be there.' },
          { from: 'tsc', to: 'dev', label: 'maybe undefined', kind: 'error', note: 'The build fails on `orders[0].id`.' },
          { from: 'dev', to: 'tsc', label: 'if (!latest)', note: 'You store `orders[0]` in `latest` and handle its absence.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'After the `if`, `latest` is known to be an `Order`.' },
          { from: 'app', to: 'shop', label: 'No orders yet', kind: 'response', note: 'An empty list takes its own branch.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'annotate-first',
      text: 'Write `const first: Order = orders[0]`',
      correct: false,
      why: 'An annotation helps when you want the compiler to compare a value with the type you expect. Here it already believes `orders[0]` is an `Order`, so the two agree. The annotation is erased and nothing is checked at run time.',
      flow: {
        label: 'The annotation agrees with what the compiler already believed, so the crash remains',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'first: Order', note: 'You state the type that you hope the value has.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Its own type for `orders[0]` is the same, so there is no complaint.' },
          { from: 'api', to: 'app', label: 'empty list', kind: 'data', note: 'There is no first item to hold.' },
          { from: 'app', to: 'shop', label: 'white page', kind: 'error', note: 'Reading `first.id` throws as before.', tag: { app: 'TypeError' } },
        ],
      },
    },
  ],
  explainSimply:
    'Asking for “the first letter in the box” only works if the box has letters. The new rule makes you say what to do when it is empty.',
  costs:
    'An old project may get many new errors, including in places where you know the item is there, and each needs a check. It does not check what the API sends.',
  lesson: { track: 'typescript', slug: 'tsconfig-strictness' },
  bottleneck: 'app',
};
