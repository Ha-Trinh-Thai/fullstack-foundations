import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const silencedMissing: Scenario = {
  id: 'silenced-missing',
  title: 'The cart page goes white',
  situation:
    'Some shoppers get a blank cart page and `TypeError: Cannot read properties of undefined (reading \'price\')`. Their saved cart holds a Mug and a Tote, and the Tote was removed from the catalogue last week. The code reads `products.find(byId)!.price`.',
  question: 'What do you change so these carts open again?',
  problem: {
    label: 'A saved cart names a removed product, the lookup returns undefined and the page crashes',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'find(byId)!.price', note: 'The `!` says “there is always a result”.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The compiler takes your word. The `!` leaves no code behind.' },
      { from: 'api', to: 'app', label: 'no Tote', kind: 'data', note: 'The catalogue no longer contains it.' },
      { at: 'app', note: 'The lookup returns `undefined`, and reading `price` from it throws.', set: { app: 'down' }, tag: { app: 'TypeError' } },
      { from: 'app', to: 'shop', label: 'white page', kind: 'error', note: 'Not even the Mug can be bought.' },
    ],
  },
  options: [
    {
      id: 'cast',
      text: 'Swap the `!` for `as Product` around the product lookup',
      correct: false,
      why: 'A cast can help when you have already checked a value in a way the compiler cannot follow. Nothing was checked here. Like `!`, `as` is removed from the built code.',
      flow: {
        label: 'The cast is erased and the page still crashes',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'as Product', note: 'A different way of saying “trust me”.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The JavaScript that runs has not changed.' },
          { at: 'app', note: 'The Tote is still not found, and the read still throws.', tag: { app: 'TypeError' } },
          { from: 'app', to: 'shop', label: 'white page', kind: 'error', note: 'Nothing is different for the shopper.' },
        ],
      },
    },
    {
      id: 'check-first',
      text: 'Show “no longer sold” when the lookup finds nothing',
      correct: true,
      why: 'The lookup can fail, so the code has to say what happens then. After the `if`, the compiler knows the product exists without any `!`, and the test is real JavaScript that runs. The Tote is shown as unavailable and left out of the total.',
      flow: {
        label: 'The code tests the lookup, so the cart opens and marks the removed product',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'if (!product)', note: 'You remove the `!` and handle both results.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The test stays in the built code.' },
          { from: 'api', to: 'app', label: 'no Tote', kind: 'data', note: 'The catalogue is the same as before.' },
          { at: 'app', note: 'The Tote takes the other branch: it is marked and not counted.', set: { app: 'good' }, tag: { app: 'no crash' } },
          { from: 'app', to: 'shop', label: 'Mug: 800', kind: 'response', note: 'The cart opens and the Mug can still be bought.' },
        ],
      },
    },
    {
      id: 'null-checks-off',
      text: 'Turn `strictNullChecks` off in the project settings',
      correct: false,
      why: 'Turning a check off can be a short step while moving old JavaScript over. It only changes what the compiler reports, not what the lookup returns. It also hides every other place where a value may be absent.',
      flow: {
        label: 'With null checks off the compiler stays quiet and the page still crashes',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'check off', note: 'The compiler stops tracking `null` and `undefined`.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The `!` is now pointless, but the code runs the same.' },
          { at: 'app', note: '`find` still returns `undefined` for the Tote.', tag: { app: 'TypeError' } },
          { from: 'app', to: 'shop', label: 'white page', kind: 'error', note: 'The crash is unchanged, and the next one will be harder to spot.' },
        ],
      },
    },
  ],
  explainSimply:
    'Telling a friend “the parcel is definitely on the doorstep” does not put it there. Ask them to look first, and tell them what to do if the step is empty.',
  costs:
    'You have to decide, and design, what the page does for a product that is gone. The API must still refuse to sell it at checkout, because this fix only changes what the web app shows.',
  lesson: { track: 'typescript', slug: 'narrowing-control-flow' },
  bottleneck: 'app',
};
