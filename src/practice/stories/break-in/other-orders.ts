import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ben: FlowNode = { id: 'ben', label: 'Ben', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 9.5, y: 3, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'orders', x: 19, y: 3, kind: 'db' };

export const otherOrders: Scenario = {
  id: 'other-orders',
  title: 'Someone else’s order',
  situation:
    'A shopper writes in: on the page for order 1042 they changed the number in the address to 1041 and saw a stranger’s name and address. The route does require a login, and then it loads the order by its number.',
  question: 'How do you fix this?',
  problem: {
    label: 'Ben is logged in, asks for another number and is shown Ana’s order',
    w: 24,
    h: 8,
    nodes: [ben, api, db],
    hops: [
      { from: 'ben', to: 'api', label: 'GET order 1041', note: 'Ben is logged in. He edits the number in the address.' },
      { at: 'api', note: 'The API checks that he is logged in, and nothing else.', tag: { api: 'logged in' } },
      { from: 'api', to: 'db', label: 'find 1041', kind: 'data', note: 'The query asks for the order number only.' },
      { from: 'db', to: 'api', label: 'Ana’s order', kind: 'data', note: 'The database returns what it was asked for.' },
      { from: 'api', to: 'ben', label: 'Ana’s address', kind: 'error', note: 'Ben reads an order that is not his.', set: { api: 'hot' }, tag: { api: 'no owner check' } },
    ],
  },
  options: [
    {
      id: 'owner-check',
      text: 'Make the API return an order only if it belongs to the logged-in user',
      correct: true,
      why: 'Put the owner in the query: the order id and the user id from the checked login must both match. Someone else’s order now looks the same as a missing one and gets 404. Lists, exports and updates need the same rule.',
      flow: {
        label: 'The query filters by owner, so Ben gets 404 for Ana’s order',
        w: 24,
        h: 8,
        nodes: [ben, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'ben', to: 'api', label: 'GET order 1041', note: 'Ben tries the same thing.' },
          { from: 'api', to: 'db', label: '1041 and Ben', kind: 'data', note: 'The user id comes from the checked login, never from the request.' },
          { from: 'db', to: 'api', label: 'no rows', kind: 'data', note: 'Order 1041 is not Ben’s, so nothing matches.' },
          { from: 'api', to: 'ben', label: '404', kind: 'response', note: 'He cannot even tell whether that order exists.', set: { api: 'good' }, tag: { api: 'owner checked' } },
        ],
      },
    },
    {
      id: 'random-ids',
      text: 'Replace order numbers with long random ids',
      correct: false,
      why: 'Random ids make guessing much harder and hide how many orders you sell. They are still not a permission check. Ids travel in links, logs and screenshots, and whoever is logged in and has one can read that order.',
      flow: {
        label: 'With random ids, a shared link still opens another person’s order',
        w: 24,
        h: 8,
        nodes: [ben, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'ben', to: 'api', label: 'GET copied id', note: 'Ben has Ana’s order id from a screenshot she sent him.' },
          { from: 'api', to: 'db', label: 'find that id', kind: 'data', note: 'The query still asks for the id only.' },
          { from: 'db', to: 'api', label: 'Ana’s order', kind: 'data', note: 'The id is right, so the row comes back.' },
          { from: 'api', to: 'ben', label: 'Ana’s address', kind: 'error', note: 'Harder to guess, but not protected.', set: { api: 'hot' }, tag: { api: 'no owner check' } },
        ],
      },
    },
    {
      id: 'hide-link',
      text: 'Remove order links from the page and open orders with a button instead',
      correct: false,
      why: 'Changing the page can make things tidier, but the page is not the guard. The browser still sends an order number to the API, and anyone can send their own request with any number.',
      flow: {
        label: 'Without links on the page, a request sent directly still returns Ana’s order',
        w: 24,
        h: 8,
        nodes: [ben, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'ben', to: 'api', label: 'GET order 1041', note: 'Ben skips the page and sends the request himself.' },
          { from: 'api', to: 'db', label: 'find 1041', kind: 'data', note: 'The API behaves exactly as before.' },
          { from: 'db', to: 'api', label: 'Ana’s order', kind: 'data', note: 'The row comes back.' },
          { from: 'api', to: 'ben', label: 'Ana’s address', kind: 'error', note: 'Only the page changed, not the rule.', set: { api: 'hot' }, tag: { api: 'no owner check' } },
        ],
      },
    },
  ],
  explainSimply:
    'At a parcel desk, showing you are a member gets you in the door. Before handing over a parcel, the clerk must also check that the name on it is yours, however hard the parcel number was to guess.',
  costs:
    'Every route that reads or changes orders must remember the rule, and staff who need to see all orders need their own explicit rule. Tests that try another user’s order help keep it that way.',
  lesson: { track: 'backend', slug: 'app-authorization' },
  bottleneck: 'api',
};
