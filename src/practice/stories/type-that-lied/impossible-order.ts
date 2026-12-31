import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const impossibleOrder: Scenario = {
  id: 'impossible-order',
  title: 'Loading and failed at once',
  situation:
    'An order page shows the loading spinner and “Could not load” at the same time. Its state type is `{ loading?: boolean; order?: Order; error?: string }`. When the request fails, the code runs `setState({ ...state, error })` while `loading` is still `true`.',
  question: 'What change makes the compiler reject a state like that one?',
  problem: {
    label: 'A failed request adds an error to a loading state, and the page shows both',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'three optional fields', note: 'Every field may be present or absent, in any mix.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The type allows `loading` and `error` together.' },
      { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The request for the order fails.' },
      { at: 'app', note: 'The spread keeps `loading: true` and adds `error` beside it.', set: { app: 'hot' }, tag: { app: 'both set' } },
      { from: 'app', to: 'shop', label: 'spinner and error', kind: 'error', note: 'The shopper cannot tell whether to wait or try again.' },
    ],
  },
  options: [
    {
      id: 'error-first',
      text: 'Test `error` before `loading` in the page',
      correct: false,
      why: 'Checking in a fixed order does stop this page from drawing both, and it is a quick patch. The state still holds both values, and the compiler accepts it. Another component that reads the state may check in the other order.',
      flow: {
        label: 'The page checks the error first, but the mixed state is still stored and accepted',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'if (error) first', note: 'Only the drawing code changes.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The state type is the same as before.' },
          { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The same failure leaves `loading` and `error` both set.' },
          { from: 'app', to: 'shop', label: 'Could not load', kind: 'response', note: 'This page now looks right.' },
          { at: 'app', note: 'The stored state still says loading and failed, ready to mislead the next reader of it.', tag: { app: 'both set' } },
        ],
      },
    },
    {
      id: 'all-required',
      text: 'Make all three required, using `null`',
      correct: false,
      why: 'Required fields help when every value really has all of them, so none is forgotten. Here `loading: true` with an `error` text is still a complete, valid object. Each field is still set on its own.',
      flow: {
        label: 'With required fields the loading flag and the error can still both be set',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'no more ?', note: 'Every field must now be written, with `null` for no order or no error.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'A true flag beside an error text fits this type.' },
          { from: 'api', to: 'app', label: '500', kind: 'error', note: 'The spread sets `error` and leaves `loading` alone.' },
          { from: 'app', to: 'shop', label: 'spinner and error', kind: 'error', note: 'The page looks exactly as before.' },
        ],
      },
    },
    {
      id: 'by-kind',
      text: 'Split it into one type per `kind` of state',
      correct: true,
      why: 'A union of `loading`, `ready` with an `order`, and `failed` with an `error` gives each state only its own fields. `kind` holds one value, so the page cannot be both. The old spread no longer compiles, because `loading` has no `error`.',
      flow: {
        label: 'A union of three states rejects the old update, and the page shows only the error',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'three state types', note: 'Each one has a `kind` and only the fields that state needs.' },
          { from: 'tsc', to: 'dev', label: 'old spread fails', kind: 'error', note: 'The build stops at the spread that added `error` to whatever state was there.' },
          { from: 'dev', to: 'tsc', label: 'kind: failed', note: 'You write a whole new failed state, with its message.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Each branch of the page can read only the fields of its own state.' },
          { from: 'app', to: 'shop', label: 'Could not load', kind: 'response', note: 'A failed request shows one message and no spinner.', set: { app: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'A door sign with separate “open” and “closed” cards can show both at once. A sign you flip has two sides, and only one can face the street.',
  costs:
    'Every place that sets or reads the state has to name a `kind`. If you want to keep showing an old order while it reloads, that needs its own state.',
  lesson: { track: 'typescript', slug: 'unions-intersections' },
  bottleneck: 'app',
};
