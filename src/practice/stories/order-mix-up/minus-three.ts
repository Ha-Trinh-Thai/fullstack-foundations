import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'own script', sub: 'not our form', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'orders', x: 19, y: 3.5, kind: 'db' };

export const minusThree: Scenario = {
  id: 'minus-three',
  title: 'Minus three Mugs',
  situation:
    'An order for 5 Caps at $12 and -3 Mugs at $8 was accepted, so the buyer paid $36 for $60 of Caps. The logs show it was sent straight to the API by a script, not from your order form. The shop only ever sells 1 to 99 of one item.',
  question: 'How do you stop an order like this from being accepted?',
  problem: {
    label: 'A script sends a negative quantity, the API trusts it and the total drops',
    w: 24,
    h: 10,
    nodes: [script, api, db],
    hops: [
      { from: 'script', to: 'api', label: '5 Caps, -3 Mugs', note: 'The request skips the web page and its form.' },
      { at: 'api', note: 'The handler multiplies and adds: $60 minus $24.', tag: { api: 'total $36' } },
      { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'The order is stored as if it made sense.', set: { db: 'hot' }, tag: { db: 'qty -3' } },
      { from: 'api', to: 'script', label: '201 created', kind: 'response', note: 'The buyer gets $60 of Caps for $36.' },
    ],
  },
  options: [
    {
      id: 'api-check',
      text: 'Check each quantity in the API and refuse bad ones',
      correct: true,
      why: 'Every order passes through the API, whoever sends it. Require a whole number from 1 to 99 before any other work, and answer 422 naming the field. It does not repair orders already saved, so find and review those.',
      flow: {
        label: 'The API checks the quantity first and refuses the order before it reaches the database',
        w: 24,
        h: 10,
        nodes: [script, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: '5 Caps, -3 Mugs', note: 'The same request arrives.' },
          { at: 'api', note: 'Before anything else, the handler checks every quantity.', tag: { api: '-3 refused' } },
          { from: 'api', to: 'script', label: '422 qty invalid', kind: 'error', note: 'The reply says which field is wrong.' },
          { at: 'db', note: 'Nothing was written. Honest orders pass the same check and are saved.', set: { db: 'good' }, tag: { db: 'no bad order' } },
        ],
      },
    },
    {
      id: 'form-minimum',
      text: 'Set a minimum of 1 on the quantity box in the form',
      correct: false,
      why: 'This is good for shoppers, who see the mistake before sending. But the form is only one way to reach the API. This request came from a script, which never loads the form.',
      flow: {
        label: 'The form now refuses negative numbers, but the script does not use the form',
        w: 24,
        h: 10,
        nodes: [script, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The new web page ships with a minimum of 1 on the quantity box.', tag: { api: 'form updated' } },
          { from: 'script', to: 'api', label: '5 Caps, -3 Mugs', note: 'The script sends its request exactly as before.' },
          { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'The API still trusts it.', tag: { db: 'qty -3' } },
          { from: 'api', to: 'script', label: '201 created', kind: 'response', note: 'The discount still works.' },
        ],
      },
    },
    {
      id: 'hide-negative',
      text: 'Hide orders that have a total below zero from staff',
      correct: false,
      why: 'Filtering can keep broken rows out of a packing list while you investigate. It blocks nothing, and it would not even catch this order, whose total is $36.',
      flow: {
        label: 'The bad order has a positive total, so the filter lets it through to packing',
        w: 24,
        h: 10,
        nodes: [script, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The staff list now leaves out totals below zero.', tag: { api: 'filter on' } },
          { from: 'script', to: 'api', label: '5 Caps, -3 Mugs', note: 'The request is accepted as before.' },
          { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'It is saved with a total of $36.', tag: { db: 'total $36' } },
          { from: 'db', to: 'api', label: 'still listed', kind: 'response', note: '$36 is not below zero, so the order is packed.' },
        ],
      },
    },
  ],
  explainSimply:
    'A sign on the front door saying "no knives" does not help if people can walk in the back. The guard has to stand where everyone must pass.',
  costs:
    'The limits now live in the API, and the form should show the same ones or shoppers get surprises. A rule that is too strict will turn away real orders.',
  lesson: { track: 'backend', slug: 'validation-errors' },
  bottleneck: 'db',
};
