import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'staff', x: 19.5, y: 7.5, kind: 'client' };

export const driftedCopy: Scenario = {
  id: 'drifted-copy',
  title: 'The SKU that vanished',
  situation:
    'After staff edit a product’s price, its `sku` (stock code) is gone. The edit form uses a hand-written type, `ProductForm`, with `name`, `price` and `stock`, and `toForm(product): ProductForm` builds exactly those three. The API replaces the whole product with what the form sends, and `sku` was added to `Product` last week.',
  question: 'What do you change so the next new field is not lost too?',
  problem: {
    label: 'The hand-written form type lacks the new field, so saving erases it',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'three fields', note: 'The form type was written by hand, before `sku` existed.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Nothing says this type has to follow `Product`.' },
      { from: 'app', to: 'api', label: 'save without sku', kind: 'data', note: 'The save carries only the three fields.' },
      { at: 'app', note: 'The API stores what it received, so the stock code is erased.', set: { app: 'hot' }, tag: { app: 'sku lost' } },
      { from: 'app', to: 'shop', label: 'sku is blank', kind: 'error', note: 'Staff find the code missing after a simple price change.' },
    ],
  },
  options: [
    {
      id: 'add-field',
      text: 'Add `sku` to the form type and to `toForm`',
      correct: false,
      why: 'This is the right repair for today, and it stops the loss of `sku`. The form type is still a separate list. The next field added to `Product` will go missing the same silent way.',
      flow: {
        label: 'The stock code is kept, but the next new field is erased again',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'add sku twice', note: 'Both hand-kept lists get the field.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The two lists are still unconnected to `Product`.' },
          { from: 'dev', to: 'tsc', label: 'Product gets colour', note: 'Some weeks later, another field arrives and the form is forgotten.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'There is still no error to remind anyone.' },
          { from: 'app', to: 'shop', label: 'colour is blank', kind: 'error', note: 'The same kind of loss, with a new field.', tag: { app: 'colour lost' } },
        ],
      },
    },
    {
      id: 'any-field',
      text: 'Let the form type take any other field',
      correct: false,
      why: 'An open type such as `[key: string]: unknown` suits data whose field names are not known in advance. It permits extra fields but requires none. `toForm` still copies three.',
      flow: {
        label: 'An open form type allows more fields but does not make anyone copy them',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: '[key: string]', note: 'The type now welcomes any extra field.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Leaving `sku` out is still allowed.' },
          { from: 'app', to: 'api', label: 'save without sku', kind: 'data', note: '`toForm` has not changed.' },
          { from: 'app', to: 'shop', label: 'sku is blank', kind: 'error', note: 'The stock code is erased as before.', tag: { app: 'sku lost' } },
        ],
      },
    },
    {
      id: 'derive',
      text: "Define the form as `Omit<Product, 'id'>`",
      correct: true,
      why: 'The form type is now computed from `Product`, without the `id`. When `Product` gains a required field, `toForm` fails to compile until it copies that field, because it declares `ProductForm` as its return type. An optional field would not be forced this way.',
      flow: {
        label: 'The derived type makes the build fail until the stock code is copied',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'derive from Product', note: 'There is one hand-written list of fields now.' },
          { from: 'tsc', to: 'dev', label: 'sku is missing', kind: 'error', note: '`toForm` returns an object without a required field.' },
          { from: 'dev', to: 'tsc', label: 'copy sku', note: 'You add it to the returned object.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Every required field except `id` is in the form.' },
          { from: 'app', to: 'api', label: 'save with sku', kind: 'data', note: 'The save now carries the stock code.', set: { app: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'A photocopied shopping list does not change when you add milk to the original. Read from the original each time, and the milk is there.',
  costs:
    'Every field added to `Product` now lands in the form type, even one staff should never edit, which you must then leave out by name. The erased codes still have to be restored.',
  lesson: { track: 'typescript', slug: 'utility-types' },
  bottleneck: 'app',
};
