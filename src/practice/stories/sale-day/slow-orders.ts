import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 8, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '45M orders', x: 19, y: 3.5, kind: 'db' };

export const slowOrders: Scenario = {
  id: 'slow-orders',
  title: 'Order history takes 9 seconds',
  situation:
    'Shoppers check "My orders" again and again during the sale, and the page takes 9 seconds, sometimes ending in a timeout error. The API servers are at 15% CPU. Postgres is busy, and its query plan says it reads all 45 million orders to find one customer’s 30.',
  question: 'The page is painfully slow. What do you do first?',
  problem: {
    label: 'A request for order history makes the database read all 45 million orders, which takes 9 seconds',
    w: 24,
    h: 10,
    nodes: [shopper, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'GET /orders', note: 'A shopper opens their order history.' },
      { from: 'api', to: 'db', label: 'WHERE customer_id = 7', note: 'The API asks for the orders of one customer.' },
      { at: 'db', note: 'The database checks all 45 million rows, one after another.', set: { db: 'hot' }, tag: { db: 'reads everything' } },
      { from: 'db', to: 'api', label: '30 rows', kind: 'response', note: 'Only 30 rows come back, after 9 seconds of work.', tag: { db: '9 s' } },
      { from: 'api', to: 'shop', label: 'page, 9 s', kind: 'response', note: 'The shopper waits, and often reloads, which starts the work again.' },
    ],
  },
  options: [
    {
      id: 'add-index',
      text: 'Add a database index on the customer id of orders',
      correct: true,
      why: 'With an index the database can jump to this customer’s rows: a few index pages, then 30 rows, in a few milliseconds. If the page also sorts by date, an index on customer id and then date serves both.',
      flow: {
        label: 'With an index on customer id the database finds the 30 orders in a few milliseconds',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build an index: customer ids kept in sorted order, each pointing to that customer’s rows.', tag: { db: 'new index' } },
          { from: 'shop', to: 'api', label: 'GET /orders', note: 'The same shopper asks again.' },
          { from: 'api', to: 'db', label: 'WHERE customer_id = 7', note: 'The database follows the index instead of reading the whole table.' },
          { from: 'db', to: 'api', label: '30 rows', kind: 'response', note: 'It reads a few index pages and 30 rows, which takes milliseconds.', set: { db: 'good' }, tag: { db: 'few ms' } },
          { from: 'api', to: 'shop', label: 'page, fast', kind: 'response', note: 'The page appears at once.' },
        ],
      },
    },
    {
      id: 'add-servers',
      text: 'Add more API servers',
      correct: false,
      why: 'More API servers help when the API is short of CPU, but these were at 15%. Each query still reads the whole table, and now more servers can send more of those queries at once.',
      flow: {
        label: 'A new API server sends more slow queries to the same database',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }, { ...api, id: 'api2', label: 'new server', y: 7 }],
        hops: [
          { from: 'shop', to: ['api', 'api2'], label: 'GET /orders', note: 'Requests are now shared with a new server.' },
          { from: 'api', to: 'db', label: 'full search', note: 'Each query still reads all 45 million rows.' },
          { from: 'api2', to: 'db', label: 'full search', note: 'The new server adds its own slow queries.', tag: { db: 'even busier' } },
          { from: 'db', to: 'api', label: '30 rows', kind: 'response', note: 'The answer still takes 9 seconds or more.', tag: { db: 'over 9 s' } },
        ],
      },
    },
    {
      id: 'raise-timeout',
      text: 'Raise the request timeout to 60 seconds',
      correct: false,
      why: 'A longer timeout means fewer error pages when the database is slowest, so it does hide some failures. It makes nothing faster. Slow requests now stay open longer and pile up.',
      flow: {
        label: 'The timeout is raised to 60 seconds and slow requests pile up while the database stays busy',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The API is now willing to wait 60 seconds.', tag: { api: 'waits 60 s' } },
          { from: 'shop', to: 'api', label: 'GET /orders', note: 'Shoppers keep asking, and some reload while waiting.' },
          { from: 'api', to: 'db', label: 'full search', note: 'Every request still reads the whole table.', tag: { db: 'queries pile up' } },
          { at: 'api', note: 'Slow queries hold every database connection in the pool, and the other open requests wait for a free one.', set: { api: 'hot' }, tag: { api: 'many waiting' } },
          { from: 'api', to: 'shop', label: 'page, very slow', kind: 'error', note: 'Fewer errors, but even longer waits.' },
        ],
      },
    },
  ],
  explainSimply:
    'To find one topic in a thick book with no index, you read every page. With the index at the back, you look up the word and turn straight to the right page.',
  costs:
    'The index takes disk space, and every new order must update it, so writes cost a little more. In Postgres, a plain `CREATE INDEX` blocks new orders until it finishes, so on a live table use `CREATE INDEX CONCURRENTLY`, which is slower but lets orders keep arriving.',
  lesson: { track: 'system-design', slug: 'indexes' },
  bottleneck: 'db',
};
