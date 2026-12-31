import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const forgottenAwait: Scenario = {
  id: 'forgotten-await',
  title: '“Saved”, but nothing changed',
  situation:
    'A shopper changes their address, reads “Saved”, and the parcel goes to the old one. The submit handler runs `saveAddress(form); showSaved();`, where `saveAddress` is `async` and throws when the API answers 500. The form component shows “Could not save” when its submit handler throws or returns a promise that rejects.',
  question: 'What change makes the page tell the truth?',
  problem: {
    label: 'The page says Saved before the save has finished, and the later failure is lost',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'saveAddress(form)', note: 'The call returns a promise, and nothing is done with it.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Ignoring a promise is legal TypeScript.' },
      { from: 'app', to: 'api', label: 'save address', note: 'The request starts, and the next line runs at once.' },
      { from: 'app', to: 'shop', label: 'Saved', kind: 'response', note: 'The page reports success before there is an answer.' },
      { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The promise rejects with nobody waiting for it. The browser console reports it, but the page does not.', set: { app: 'hot' }, tag: { app: 'error lost' } },
    ],
  },
  options: [
    {
      id: 'try-catch',
      text: 'Leave the call as it is and wrap it in `try`/`catch`',
      correct: false,
      why: '`try`/`catch` is right for errors thrown while the block is running, or by a call you `await`. Here the block finishes before the request fails, so the `catch` never runs.',
      flow: {
        label: 'The catch block is left behind before the request fails, so the page still says Saved',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'app', to: 'api', label: 'save address', note: 'The call inside `try` only starts the request.' },
          { from: 'app', to: 'shop', label: 'Saved', kind: 'response', note: 'Nothing has thrown yet, so the code carries on and leaves the block.' },
          { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The rejection comes too late for that `catch`.', tag: { app: 'error lost' } },
          { at: 'shop', note: 'The shopper leaves, believing the new address is stored.' },
        ],
      },
    },
    {
      id: 'return-type',
      text: 'Give `saveAddress` the return type `Promise<void>`',
      correct: false,
      why: 'An explicit return type keeps a function from changing what it returns by accident. The compiler already knew this one returns a promise, and it does not require anyone to wait for it. The built code is the same.',
      flow: {
        label: 'The return type changes nothing at run time and the page still says Saved',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'Promise<void>', note: 'This writes down what the compiler had already worked out.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'A promise may still be ignored.' },
          { from: 'app', to: 'shop', label: 'Saved', kind: 'response', note: 'The page does not wait.' },
          { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The failure is lost as before.', tag: { app: 'error lost' } },
        ],
      },
    },
    {
      id: 'await-lint',
      text: '`await` the save and lint with `no-floating-promises`',
      correct: true,
      why: 'With `await`, “Saved” waits for the answer, and a failure reaches this form, which says so. A plain `onSubmit` ignores the promise, so there you would also catch the error yourself. The typescript-eslint rule reports the next promise that is left loose. It needs type information, to know which calls return promises.',
      flow: {
        label: 'The handler waits for the save, so the failure reaches the form and the shopper is told',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'tsc', to: 'dev', label: 'floating promise', kind: 'error', note: 'The lint rule, using the compiler’s types, points at the loose call.' },
          { from: 'dev', to: 'tsc', label: 'await it', note: 'The handler now pauses on this line.' },
          { from: 'app', to: 'api', label: 'save address', note: '“Saved” is not shown yet.' },
          { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The handler fails, so `showSaved()` never runs.' },
          { from: 'app', to: 'shop', label: 'Could not save', kind: 'response', note: 'The shopper knows to try again.', set: { app: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'You hand a letter to a friend to post and at once tell everyone it has arrived. If they drop it, nobody finds out. Wait until they come back and say it went.',
  costs:
    'The shopper now waits for the API before seeing “Saved”, and typed lint rules make linting slower. The rule can be silenced with `void`, and the 500 in the API still needs fixing.',
  lesson: { track: 'typescript', slug: 'errors-async' },
  bottleneck: 'app',
};
