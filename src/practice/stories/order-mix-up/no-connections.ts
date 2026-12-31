import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: '2 API servers', x: 9, y: 3.5, w: 4.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'limit 100', x: 19, y: 3.5, kind: 'db' };

export const noConnections: Scenario = {
  id: 'no-connections',
  title: '"Sorry, too many clients"',
  situation:
    'Checkouts fail because Postgres refuses new connections: it allows 100, and ordinary users get 97 of them. Each request opens its own connection and closes it when the reply is ready, about 0.3 seconds later, though its query takes 2 ms. About 500 requests a second arrive, and traffic is expected to double.',
  question: 'What is the lasting fix?',
  problem: {
    label: 'Every request opens its own connection, so 150 are wanted at once and Postgres refuses some',
    w: 24,
    h: 10,
    nodes: [shoppers, api, db],
    hops: [
      { from: 'shop', to: 'api', label: '500 req/s', note: 'The evening rush arrives.' },
      { from: 'api', to: 'db', label: 'connect, each time', note: 'Each request logs in to Postgres afresh, which starts a new process there.' },
      { at: 'api', note: 'Each connection is held for 0.3 seconds, so about 150 are wanted at once.', tag: { api: 'wants 150' } },
      { from: 'db', to: 'api', label: 'too many clients', kind: 'error', note: 'Past the limit, Postgres says no.', set: { db: 'hot' }, tag: { db: '97 of 97' } },
      { from: 'api', to: 'shop', label: 'error page', kind: 'error', note: 'Those shoppers cannot check out.' },
    ],
  },
  options: [
    {
      id: 'raise-limit',
      text: 'Raise the connection limit in Postgres from 100 to 200 and restart it',
      correct: false,
      why: 'A higher limit is reasonable when well-sized pools really need more. It needs a restart, and each connection is a process that uses memory. Every request still pays to connect, and at double the traffic about 300 are wanted.',
      flow: {
        label: 'With a limit of 200 the errors return as soon as traffic doubles',
        w: 24,
        h: 10,
        nodes: [shoppers, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You restart Postgres with a limit of 200. For now, 150 connections fit.', tag: { db: 'limit 200' } },
          { from: 'shop', to: 'api', label: '1,000 req/s', note: 'Traffic doubles, as expected.' },
          { from: 'api', to: 'db', label: 'connect, each time', note: 'About 300 connections are now wanted at once.', tag: { api: 'wants 300' } },
          { from: 'db', to: 'api', label: 'too many clients', kind: 'error', note: 'The new limit is full too.', tag: { db: 'full again' } },
          { from: 'api', to: 'shop', label: 'error page', kind: 'error', note: 'The same failure, at a bigger size.' },
        ],
      },
    },
    {
      id: 'shared-pool',
      text: 'Share a pool of 10 per server, held only during queries',
      correct: true,
      why: 'A request borrows a connection only while it uses the database, then gives it straight back. At 2 ms each, even 1,000 requests a second keep about 2 busy, and 2 servers can never open more than 20. Holding one until the reply is ready, as today, would empty the pool at once. A transaction keeps the same connection until it ends.',
      flow: {
        label: 'Each server shares a small pool, so Postgres sees at most 20 connections',
        w: 24,
        h: 10,
        nodes: [shoppers, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'Each server creates one pool of 10 when it starts, and requests no longer keep a connection for their whole 0.3 seconds.', tag: { api: 'pool of 10' } },
          { from: 'shop', to: 'api', label: '1,000 req/s', note: 'Even at double traffic.' },
          { from: 'api', to: 'db', label: 'borrow, query', kind: 'data', note: 'A request borrows an open connection only now, to run its query, with no new login.' },
          { from: 'db', to: 'api', label: 'rows', kind: 'response', note: 'It goes straight back after 2 ms, before the reply is ready.', set: { db: 'good' }, tag: { db: '20 at most' } },
          { from: 'api', to: 'shop', label: 'pages', kind: 'response', note: 'Shoppers check out again.' },
        ],
      },
    },
    {
      id: 'restart-db',
      text: 'Restart Postgres to clear the old connections',
      correct: false,
      why: 'A restart does throw away connections that are stuck or leaked. These are all in use by live requests, so new ones fill the limit within a second. The restart also cuts off orders that were half done.',
      flow: {
        label: 'Postgres restarts, drops the running requests and fills up again at once',
        w: 24,
        h: 10,
        nodes: [shoppers, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'Postgres restarts and every connection is dropped.', set: { db: 'down' }, tag: { db: 'restarting' } },
          { from: 'api', to: 'shop', label: 'error page', kind: 'error', note: 'Requests that were running fail too.' },
          { from: 'shop', to: 'api', label: '500 req/s', note: 'Shoppers try again.' },
          { from: 'api', to: 'db', label: 'connect, each time', note: 'Each request opens its own connection, just as before.', set: { db: 'hot' }, tag: { db: '97 of 97' } },
        ],
      },
    },
  ],
  explainSimply:
    'A library does not print a new copy of a book for every reader and then throw it away. It keeps a few copies, lends one, and gets it back for the next person.',
  costs:
    'You must pick the pool size so that all servers together fit the limit, and always give a borrowed connection back. A leak or a slow step while holding one makes other requests wait. Set a connection timeout too, so that a request facing a full pool fails clearly instead of waiting for ever.',
  lesson: { track: 'backend', slug: 'connection-pooling' },
  bottleneck: 'db',
};
