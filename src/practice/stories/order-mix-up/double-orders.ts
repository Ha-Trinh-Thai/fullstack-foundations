import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'web app', sub: 'on Ana’s phone', x: 0.3, y: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'orders', x: 19, y: 3.5, kind: 'db' };

export const doubleOrders: Scenario = {
  id: 'double-orders',
  title: 'One click, two orders',
  situation:
    'Ana pressed "Place order" once and got two identical orders, a few seconds apart. The web app sends the order again by itself when no reply arrives within 5 seconds. Today the API is busy and phone connections are weak, so some replies come late or never.',
  question: 'What do you change so that one purchase makes one order?',
  problem: {
    label: 'The reply to an order is late, so the web app sends the order again and a second order is saved',
    w: 24,
    h: 10,
    nodes: [shopper, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'POST /orders', note: 'Ana presses the button once.' },
      { from: 'api', to: 'db', label: 'save order 501', kind: 'data', note: 'The order is saved. The reply is what gets delayed.', tag: { db: 'order 501' } },
      { at: 'shop', note: 'After 5 seconds with no reply, the app cannot tell whether the order was saved.', tag: { shop: 'no reply' } },
      { from: 'shop', to: 'api', label: 'POST /orders again', note: 'So the app’s own code sends the same order again. Ana does nothing.' },
      { from: 'api', to: 'db', label: 'save order 502', kind: 'data', note: 'To the API this looks like a new order, so it saves it.', set: { db: 'hot' }, tag: { db: 'two orders' } },
    ],
  },
  options: [
    {
      id: 'idempotency-key',
      text: 'Send one key per order, and have the API do each key once',
      correct: true,
      why: 'This is an idempotency key, which the app reuses on every resend. The API saves the key under a unique constraint, in the same transaction as the order, so a resend finds it and gets the first reply back. A brand new checkout has a new key, so buying twice on purpose still works, and the reply is no faster than before.',
      flow: {
        label: 'The resend carries the same key, so the API returns the first order instead of saving another',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'POST, key 7f3a', note: 'The app makes a random key for this checkout and keeps it.' },
          { from: 'api', to: 'db', label: 'key + order 501', kind: 'data', note: 'One transaction saves the key, the order and the reply, so they exist together or not at all.', tag: { db: 'key 7f3a' } },
          { from: 'shop', to: 'api', label: 'again, key 7f3a', note: 'The reply is late, so the app resends with the same key.' },
          { from: 'api', to: 'db', label: 'claim key 7f3a', kind: 'data', note: 'The database refuses a second copy of the key, so no new order is made.' },
          { from: 'db', to: 'api', label: 'saved reply', kind: 'response', note: 'The API reads the reply it stored the first time.', set: { db: 'good' }, tag: { db: 'one order' } },
          { from: 'api', to: 'shop', label: '201, order 501', kind: 'response', note: 'Ana sees her one order.' },
        ],
      },
    },
    {
      id: 'disable-button',
      text: 'Disable the button after the first click',
      correct: false,
      why: 'This is worth doing, because it stops a nervous double click. But Ana clicked only once. The second request comes from the app’s automatic resend, which never touches the button.',
      flow: {
        label: 'The button is disabled, but the app resends the order by itself and a second order is saved',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'shop', note: 'The button greys out as soon as Ana presses it.', tag: { shop: 'button off' } },
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'One request goes out.' },
          { from: 'api', to: 'db', label: 'save order 501', kind: 'data', note: 'It is saved, but the reply is late.' },
          { from: 'shop', to: 'api', label: 'POST /orders again', note: 'The timer in the code resends it. A greyed-out button does not stop code.' },
          { from: 'api', to: 'db', label: 'save order 502', kind: 'data', note: 'A second order is saved.', tag: { db: 'still two' } },
        ],
      },
    },
    {
      id: 'longer-timeout',
      text: 'Make the app wait 30 seconds, not 5, before it resends the order',
      correct: false,
      why: 'A longer wait means fewer needless resends when a reply is only slow. A reply that is lost never arrives, however long you wait, so the app resends and the API saves a second order. Ana also stares at a spinner for longer.',
      flow: {
        label: 'With a 30 second wait a lost reply still leads to a resend and a second order',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'shop', note: 'The app will now wait 30 seconds.', tag: { shop: 'waits 30 s' } },
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'Ana orders once.' },
          { from: 'api', to: 'db', label: 'save order 501', kind: 'data', note: 'The order is saved.' },
          { from: 'api', to: 'shop', label: 'reply lost', kind: 'error', note: 'The phone loses signal and the reply never arrives.' },
          { from: 'shop', to: 'api', label: 'POST /orders again', note: '30 seconds later, the app sends the order again.' },
          { from: 'api', to: 'db', label: 'save order 502', kind: 'data', note: 'The same mistake, only later.', tag: { db: 'still two' } },
        ],
      },
    },
  ],
  explainSimply:
    'You phone in a pizza order and the line cuts out, so you call again. If you gave the number 7f3a both times, the shop can answer "we already have that one" instead of baking a second pizza.',
  costs:
    'The app must create the key and keep it through every resend. The API gets a key table to clean up, and must decide what to answer when a key comes back with a different order or while the first request is still running.',
  lesson: { track: 'backend', slug: 'idempotency' },
  bottleneck: 'db',
};
