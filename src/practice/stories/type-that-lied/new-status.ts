import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 19.5, y: 7.5, kind: 'client' };

export const newStatus: Scenario = {
  id: 'new-status',
  title: 'An order with a blank label',
  situation:
    'Since yesterday the API can send a seventh order status, `partially_refunded`, and those orders show an empty label. The web app keeps its own hand-written `OrderStatus` with six values. Its `label()` function is a `switch` with no `default` and no declared return type.',
  question: 'How do you fix it so the next new status is harder to forget?',
  problem: {
    label: 'The API sends a status the web app does not list, the switch matches nothing and the label is blank',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'six statuses', note: 'The web app’s list covers every case in its switch, so all looks complete.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The compiler knows only the list it was given.' },
      { from: 'api', to: 'app', label: 'partially_refunded', kind: 'data', note: 'The API sends a value that is not on that list.' },
      { at: 'app', note: 'No case matches, so the function returns `undefined`.', set: { app: 'hot' }, tag: { app: 'no case' } },
      { from: 'app', to: 'shop', label: 'blank label', kind: 'error', note: 'The shopper cannot tell what happened to the money.' },
    ],
  },
  options: [
    {
      id: 'exhaustive',
      text: 'Add it to `OrderStatus` and check the switch with `never`',
      correct: true,
      why: 'A `default` that passes the value to `assertNever`, which accepts only `never`, fails the build while any listed status has no case. It works only if the list matches what the API sends, so the type has to be updated, or shared with the API, when the API changes.',
      flow: {
        label: 'The updated type makes the build fail until the new status has a label',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'seventh status', note: 'You add the value to the type and end the switch with `assertNever`.' },
          { from: 'tsc', to: 'dev', label: 'not never', kind: 'error', note: 'One status is left over in `default`, so the build stops there.' },
          { from: 'dev', to: 'tsc', label: 'add the case', note: 'You write the label “Partly refunded”.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Every listed status now has a case.' },
          { from: 'app', to: 'shop', label: 'Partly refunded', kind: 'response', note: 'The shopper sees what happened.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'default-unknown',
      text: 'Add a `default` case that returns the text “Unknown”',
      correct: false,
      why: 'A fallback label is better than a blank one for a value nobody could foresee. Here you know the value and can name it. A plain `default` also tells the compiler that every future status is handled.',
      flow: {
        label: 'A default label hides the gap: the shopper sees Unknown and the build stays green',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'default case', note: 'Anything not listed gets the same answer.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'It will keep passing whatever status is added later.' },
          { from: 'api', to: 'app', label: 'partially_refunded', kind: 'data', note: 'The new value falls into `default`.' },
          { from: 'app', to: 'shop', label: 'Unknown', kind: 'error', note: 'The shopper still does not know if money is coming back.' },
        ],
      },
    },
    {
      id: 'string-type',
      text: 'Type `status` as `string` so any API value fits it',
      correct: false,
      why: 'A `string` is honest when the values really are open-ended, such as a free note. It changes nothing in the running app, which still has no case for this value. It also stops the compiler from catching misspelt or forgotten statuses.',
      flow: {
        label: 'Typing the status as a string leaves the switch without a case and removes the checks',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'hot' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'status: string', note: 'Now every text counts as a status.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'There is no list left to check the switch against.' },
          { from: 'api', to: 'app', label: 'partially_refunded', kind: 'data', note: 'No case matches it.' },
          { from: 'app', to: 'shop', label: 'blank label', kind: 'error', note: 'The same empty space as before.' },
        ],
      },
    },
  ],
  explainSimply:
    'A sorting tray has one slot per kind of letter. Write every kind on a checklist, and refuse to open the post room until each has a slot. A new kind only gets noticed if somebody adds it to the checklist.',
  costs:
    'Each new status now stops the build until it has a label. A status the web app has not been told about still arrives unchecked, and the `throw` in `assertNever` can then break the page instead of leaving a blank label, so catch it and decide what to show.',
  lesson: { track: 'typescript', slug: 'exhaustiveness-satisfies' },
  bottleneck: 'app',
};
