import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const widenedMethod: Scenario = {
  id: 'widened-method',
  title: 'Express parcels sent by post',
  situation:
    "Orders in an express campaign went by ordinary post. The code has `const campaign = { delivery: 'expres' }` and calls `book(campaign.delivery as Delivery)`, where `Delivery` is `'post' | 'express'`. The cast was added because the compiler said a `string` is not a `Delivery`, and `book` sends anything but `'express'` by post.",
  question: 'Besides fixing the spelling, how do you let the compiler catch the next typo in this object?',
  problem: {
    label: 'A misspelt delivery value is cast to the narrow type and the parcel goes by post',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'delivery as Delivery', note: 'The property was widened to `string`, and the cast hides that.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'A cast from `string` to these two values is accepted without a check.' },
      { at: 'app', note: '`expres` is not equal to `express`, so `book` takes the post branch.', set: { app: 'hot' }, tag: { app: 'by post' } },
      { from: 'app', to: 'shop', label: 'slow parcel', kind: 'error', note: 'The shopper was promised express delivery.' },
    ],
  },
  options: [
    {
      id: 'as-const',
      text: 'Mark the object `as const`; drop the cast',
      correct: true,
      why: "`as const` stops the widening, so `campaign.delivery` has the exact type `'expres'`. Without the cast, `book` rejects that and you correct the spelling. A type annotation on the object would also work.",
      flow: {
        label: 'The exact value is kept, the typo fails the build and express parcels go by courier',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'as const, no cast', note: 'The compiler now sees the exact text in the object.' },
          { from: 'tsc', to: 'dev', label: 'expres rejected', kind: 'error', note: 'It is not one of the two allowed values.' },
          { from: 'dev', to: 'tsc', label: 'express', note: 'You correct the spelling.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'This time the value was compared with the allowed ones.' },
          { from: 'app', to: 'shop', label: 'express parcel', kind: 'response', note: 'The campaign now books a courier.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'take-string',
      text: 'Let `book` take any `string`; drop the cast',
      correct: false,
      why: 'Removing a cast is a good aim, and a `string` parameter suits values that are open-ended. Delivery has only two valid values. With this change the compiler accepts every misspelling.',
      flow: {
        label: 'A string parameter accepts the typo, so the parcel still goes by post',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'book(string)', note: 'Any text is now a legal argument.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'There is no list of values left to compare with.' },
          { at: 'app', note: '`book` receives `expres` and takes the post branch.', tag: { app: 'by post' } },
          { from: 'app', to: 'shop', label: 'slow parcel', kind: 'error', note: 'Nothing is different for the shopper.' },
        ],
      },
    },
    {
      id: 'cast-inside',
      text: 'Move the cast into the object’s own line',
      correct: false,
      why: "Writing the type near the value helps a reader, and the property is no longer a plain `string`. A cast still tells the compiler to trust you: `'expres' as Delivery` is accepted.",
      flow: {
        label: 'The cast beside the value accepts the misspelling too',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'expres as Delivery', note: 'The same promise, made one line earlier.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The compiler lets this cast through, typo and all.' },
          { at: 'app', note: 'The value in the running code is still `expres`.', tag: { app: 'by post' } },
          { from: 'app', to: 'shop', label: 'slow parcel', kind: 'error', note: 'The parcel is still late.' },
        ],
      },
    },
  ],
  explainSimply:
    'Writing “trust me, it is a valid stamp” on an envelope does not check the stamp. Show the clerk the stamp itself, and a wrong one is turned back.',
  costs:
    'The whole object becomes read-only for the compiler, so code that changes `campaign` later no longer compiles. Values loaded from a server still need a run-time check.',
  lesson: { track: 'typescript', slug: 'inference-widening' },
  bottleneck: 'app',
};
