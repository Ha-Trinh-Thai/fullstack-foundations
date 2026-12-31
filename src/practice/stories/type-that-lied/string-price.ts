import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const stringPrice: Scenario = {
  id: 'string-price',
  title: 'A Mug costs thousands of euros',
  situation:
    'One Mug (800 cents) plus 500 cents of shipping shows as 800500 cents. The web app does `const order: Order = await res.json()`, where `Order` says `priceCents: number`, but the response holds `"priceCents": "800"` in quotes. The column is a `bigint`, which the Postgres driver hands to the API as text.',
  question: 'What should the web app do so the declared type cannot mislead it like this?',
  problem: {
    label: 'The API sends the price as text, so adding shipping joins the two values into 800500',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'price: number', note: 'The type is a description that somebody wrote by hand.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: '`res.json()` is `any`, so it fits `Order` without a question. The types are then removed.' },
      { from: 'api', to: 'app', label: '"800"', kind: 'data', note: 'What arrives is text. Nothing compares it with the type.' },
      { at: 'app', note: 'With text on one side, `+` joins: `"800" + 500` is `"800500"`.', set: { app: 'hot' }, tag: { app: '"800500"' } },
      { from: 'app', to: 'shop', label: 'EUR 8,005.00', kind: 'error', note: 'The page divides by 100 and shows the result.' },
    ],
  },
  options: [
    {
      id: 'schema',
      text: 'Parse the response with a schema as it arrives',
      correct: true,
      why: 'A schema is code that looks at the real value while the app runs. Here it uses `z.coerce.number().int().positive()`, which turns `"800"` into 800 and rejects empty or nonsense text. A plain `z.number()` would reject the response instead, which shows an error rather than a price made of joined text.',
      flow: {
        label: 'A schema converts the text price to a number as it arrives, and the total is 1300',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'OrderSchema', note: 'The type is now derived from the schema, so there is one description.' },
          { from: 'api', to: 'app', label: '"800"', kind: 'data', note: 'The API still sends text.' },
          { at: 'app', note: 'The schema converts it to the number 800 and checks it, before any sum.', tag: { app: '800' } },
          { from: 'app', to: 'shop', label: '1300 cents', kind: 'response', note: '800 plus 500 is now arithmetic.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'cast',
      text: 'Write `as Order` after `await res.json()` there',
      correct: false,
      why: 'A cast can help when you know more than the compiler and have checked the value yourself. It is removed from the built code, so it converts and checks nothing. The text stays text.',
      flow: {
        label: 'The cast disappears in the build and the price is still joined as text',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'as Order', note: 'This tells the compiler to believe you.' },
          { from: 'tsc', to: 'app', label: 'cast removed', kind: 'response', note: 'The JavaScript that runs is the same as before.' },
          { from: 'api', to: 'app', label: '"800"', kind: 'data', note: 'The same text arrives.' },
          { from: 'app', to: 'shop', label: '800500 cents', kind: 'error', note: 'Still joined, not added.' },
        ],
      },
    },
    {
      id: 'return-type',
      text: 'Declare that `total()` returns a `number`',
      correct: false,
      why: 'A return type is useful for catching a function body that disagrees with its promise. The compiler believes `priceCents` is a number, so this body looks right to it. At run time the annotation is gone and the function still returns text.',
      flow: {
        label: 'The return type compiles and is erased, so the function still returns text',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'total(): number', note: 'Only the description of the function changes.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Number plus number gives number, as far as the types know.' },
          { from: 'api', to: 'app', label: '"800"', kind: 'data', note: 'The same text arrives.' },
          { from: 'app', to: 'shop', label: '800500 cents', kind: 'error', note: 'A type annotation converts nothing.' },
        ],
      },
    },
  ],
  explainSimply:
    'A box labelled “6 eggs” does not count the eggs. Somebody has to open it at the door and look, and only then is the label worth trusting.',
  costs:
    'You write and maintain a schema for each kind of data that comes in, and it runs on every response. Converting here also hides that the API sends text, so decide whether to fix it at the source too.',
  lesson: { track: 'typescript', slug: 'runtime-validation' },
  bottleneck: 'app',
};
