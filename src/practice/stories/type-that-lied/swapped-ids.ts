import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const swappedIds: Scenario = {
  id: 'swapped-ids',
  title: 'The refund went to a stranger',
  situation:
    'Customer "31" asked for a refund of order "7", 2000 cents, but order "31", someone else’s, was refunded. The support screen calls `refund(order.customerId, order.id)`, while the function is declared as `refund(id: string, buyer: string)` and sends the first value as the order. The API refunds whichever order it is given.',
  question: 'Besides fixing this call, how do you make the compiler catch the next mix-up?',
  problem: {
    label: 'Two ids of the same type are swapped, the build passes and the wrong order is refunded',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'refund("31", "7")', note: 'The customer id sits where the order id belongs.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Both are `string`, and that is all the signature asks.' },
      { from: 'app', to: 'api', label: 'refund order "31"', note: 'The support screen sends the customer id as the order.', set: { app: 'hot' } },
      { at: 'api', note: 'Order "31" exists, so the request succeeds.', tag: { api: 'wrong order' } },
      { from: 'app', to: 'shop', label: 'no refund', kind: 'error', note: 'Customer "31" is still waiting for the money.' },
    ],
  },
  options: [
    {
      id: 'alias',
      text: 'Declare aliases such as `type OrderId = string` for both',
      correct: false,
      why: 'An alias makes a signature easier to read. It is only a second name, so an `OrderId`, a `CustomerId` and any `string` remain the same type. The swapped call still compiles.',
      flow: {
        label: 'Aliases give the two ids different names but the same type, so the swap still compiles',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'two aliases', note: 'Both stand for `string`.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The compiler compares what a type contains, not its name.' },
          { from: 'app', to: 'api', label: 'refund order "31"', note: 'A swapped call like this one is still allowed.' },
          { from: 'app', to: 'shop', label: 'no refund', kind: 'error', note: 'The mistake can happen again.' },
        ],
      },
    },
    {
      id: 'rename',
      text: 'Rename the parameters to `orderId` and `customerId`',
      correct: false,
      why: 'Clear names are worth having and help a reviewer spot the mistake. The compiler matches arguments by position and type, never by name. Both are still `string`.',
      flow: {
        label: 'Clearer parameter names do not stop two strings being passed in the wrong order',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'new names', note: 'The signature now reads better.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Names play no part in the check.' },
          { from: 'app', to: 'api', label: 'refund order "31"', note: 'A swapped call like this one is still allowed.' },
          { from: 'app', to: 'shop', label: 'no refund', kind: 'error', note: 'It is left to a person to notice.' },
        ],
      },
    },
    {
      id: 'brand',
      text: 'Give each id a branded type where data enters',
      correct: true,
      why: 'A brand such as `string & { readonly __brand: \'OrderId\' }` makes the two types differ. One small function per id checks a raw string where it comes in and holds the only cast, so later code cannot mix them up. Brands exist only for the compiler and change nothing at run time.',
      flow: {
        label: 'Branded id types turn the swapped call into a build error, and the corrected app refunds order 7',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'api', to: 'app', label: 'order data', kind: 'data', note: 'Each id is checked and branded as it arrives from the API.' },
          { from: 'dev', to: 'tsc', label: 'swapped call', note: '`refund` now asks for an `OrderId`, then a `CustomerId`.' },
          { from: 'tsc', to: 'dev', label: 'wrong id type', kind: 'error', note: 'A `CustomerId` is not an `OrderId`, so the build fails.' },
          { from: 'dev', to: 'tsc', label: 'fix the order', note: 'You pass `order.id` first.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The next swap of these two will fail the same way.', set: { app: 'good' } },
          { from: 'app', to: 'shop', label: 'order "7" refunded', kind: 'response', note: 'The right order is refunded from now on.' },
        ],
      },
    },
  ],
  explainSimply:
    'A locker key and a house key look alike if both are plain metal. Give each a different shape, and the wrong one will not go into the lock.',
  costs:
    'Every place where ids come in needs its constructor, and tests need it too. A constructor cannot notice that it was handed the wrong id, and brands cannot tell two order ids apart or check who owns one. The refund already made still has to be put right.',
  lesson: { track: 'typescript', slug: 'branded-types' },
  bottleneck: 'app',
};
