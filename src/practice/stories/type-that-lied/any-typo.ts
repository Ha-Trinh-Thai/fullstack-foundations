import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const anyTypo: Scenario = {
  id: 'any-typo',
  title: 'The cart total is not a number',
  situation:
    'A cart with two Mugs at 800 cents and one Cap at 1200 shows “Total: NaN”, yet the build passed. The API sends each line with `price` and `qty`, but the function that adds them takes `lines: any` and reads `line.prise`. The project still has an old, loose `tsconfig`.',
  question: 'The total should be 2800 cents. What do you change?',
  problem: {
    label: 'A misspelt property passes the compiler and the cart page shows a total of NaN',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'line.prise', note: 'A letter is wrong in the property name.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Anything may be read from an `any` value, so the compiler has nothing to say.' },
      { from: 'api', to: 'app', label: 'price, qty', kind: 'data', note: 'The data is fine. It has `price`, not `prise`.' },
      { at: 'app', note: '`line.prise` is `undefined`, and `undefined` times 2 is `NaN`.', set: { app: 'hot' }, tag: { app: 'NaN' } },
      { from: 'app', to: 'shop', label: 'Total: NaN', kind: 'error', note: 'The shopper cannot tell what the cart costs.' },
    ],
  },
  options: [
    {
      id: 'default-zero',
      text: 'Fall back to 0 with `?? 0` when a price is missing',
      correct: false,
      why: 'A fallback helps when a value is allowed to be absent and 0 is the true answer then. Here the price is there under another name, so every line counts as 0. A loud `NaN` turns into a quiet, wrong total.',
      flow: {
        label: 'The fallback turns the NaN into a total of zero, which looks real and is wrong',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'line.prise ?? 0', note: 'The misspelt name stays, with a fallback beside it.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The value is still `any`, so nothing is checked.' },
          { at: 'app', note: '`line.prise` is still `undefined`, so each line now counts as 0.', tag: { app: 'total 0' } },
          { from: 'app', to: 'shop', label: 'Total: 0', kind: 'error', note: 'It looks like a real price, so it is harder to notice than `NaN`.' },
        ],
      },
    },
    {
      id: 'real-type',
      text: 'Replace `any` by the real type, with `strict` on',
      correct: true,
      why: 'With the real type, the compiler rejects `prise` and you correct the spelling. `strict` alone would not point at the misspelling: it reports an `any` that TypeScript had to assume, not one somebody wrote. `strict` is there to stop new untyped parameters from slipping in.',
      flow: {
        label: 'With a real type the compiler rejects the misspelling, and the corrected app shows 2800',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'lines: CartLine[]', note: '`CartLine` lists `price` and `qty`. `strict` goes on in the same change.' },
          { from: 'tsc', to: 'dev', label: 'no prise on CartLine', kind: 'error', note: 'The build fails at the exact line, before any shopper sees it.' },
          { from: 'dev', to: 'tsc', label: 'line.price', note: 'You correct the name, along with anything else `strict` reports.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'This time the pass means the property exists on the type.' },
          { from: 'app', to: 'shop', label: 'Total: 2800', kind: 'response', note: 'Two Mugs and a Cap add up.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'log-total',
      text: 'Log the total and each line before the page shows it',
      correct: false,
      why: 'Logging helps you find where a bad value starts, and it is a fair step while you are still looking. It changes nothing for the shopper, and the compiler still accepts the next misspelling.',
      flow: {
        label: 'A log line records the NaN while the shopper still sees it',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'add console.log', note: 'The calculation itself is not touched.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The misspelt read is still allowed.' },
          { at: 'app', note: 'The log shows good lines and a total of `NaN`, in each shopper’s own browser.', tag: { app: 'logged NaN' } },
          { from: 'app', to: 'shop', label: 'Total: NaN', kind: 'error', note: 'The page shows the same thing as before.' },
        ],
      },
    },
  ],
  explainSimply:
    'A form with a box marked “anything” accepts whatever you write, mistakes and all. Give the form named boxes, and the clerk can say “there is no box called that” while you are still at the desk.',
  costs:
    'On an old codebase `strict` can report a great many errors, so you may need to turn its flags on one at a time. It still allows a written `any`, and the type does not check what the API really sends.',
  lesson: { track: 'typescript', slug: 'tsconfig-strictness' },
  bottleneck: 'app',
};
