import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '6M orders', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };
const totals: FlowNode = { id: 'totals', label: 'daily totals', sub: 'a small table', x: 19.5, y: 8.2, w: 4, h: 2, kind: 'db' };

export const rawCount: Scenario = {
  id: 'raw-count',
  title: 'Checkout stalls every minute',
  situation:
    'The owner’s sales chart covers all 6 million orders, and once a minute the API adds them all up again, which takes 40 seconds. All viewers already share that one result, and checkout is slow while it is being worked out. The owner needs figures that are less than a minute old.',
  question: 'The chart has to stay live. What do you change?',
  problem: {
    label: 'Once a minute the database adds up all 6 million orders for the chart, and checkout waits',
    w: 24,
    h: 8,
    nodes: [owner, dash, api, db],
    hops: [
      { from: 'owner', to: 'dash', label: 'open sales', note: 'The owner keeps the sales chart open all day.' },
      { from: 'dash', to: 'api', label: 'sales chart?', note: 'The chart needs a fresh figure every minute.' },
      { from: 'api', to: 'db', label: 'sum all orders', kind: 'data', note: 'All 6 million orders are read and added up, from the first one ever placed.', set: { db: 'hot' }, tag: { db: '40 s' } },
      { at: 'db', note: 'Checkout uses the same database, so shoppers wait while this work runs.', tag: { db: 'checkout waits' } },
      { from: 'db', to: 'api', label: 'sales per day', kind: 'response', note: 'Yesterday’s total was worked out a minute ago, and has now been worked out again.' },
      { from: 'api', to: 'dash', label: 'chart', kind: 'response', note: 'Twenty seconds later the next count begins.' },
    ],
  },
  options: [
    {
      id: 'date-index',
      text: 'Add an index on the order date, so that the count runs sooner',
      correct: false,
      why: 'An index on the date is a big help when a query needs a small slice, such as today’s orders. This chart needs every order ever placed, so all 6 million still have to be read.',
      flow: {
        label: 'An index on the order date is added, but the chart still reads every order',
        w: 24,
        h: 8,
        nodes: [owner, dash, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build an index on the order date.', tag: { db: 'new index' } },
          { from: 'dash', to: 'api', label: 'sales chart?', note: 'The next minute arrives.' },
          { from: 'api', to: 'db', label: 'sum all orders', kind: 'data', note: 'No date is ruled out, so the index has nothing to skip.', tag: { db: 'all 6M rows' } },
          { from: 'db', to: 'api', label: 'sales per day', kind: 'response', note: 'The count takes about as long as before.', tag: { db: 'about 40 s' } },
        ],
      },
    },
    {
      id: 'running-totals',
      text: 'Draw the chart from running totals that sit in a small table',
      correct: true,
      why: 'Past days hardly change, so add them up once and store one row per day. A job then recalculates the last two days every 10 seconds and overwrites those rows, which stays right even if it runs twice. With an index on the order date it reads only those two days of orders, and the chart reads about a thousand small rows.',
      flow: {
        label: 'A job overwrites recent daily totals, and the chart reads only the small table',
        w: 24,
        h: 11,
        nodes: [owner, dash, api, { ...db, tone: 'hot' }, totals],
        hops: [
          { from: 'db', to: 'totals', label: 'last 2 days', kind: 'data', note: 'After filling the past once, a job adds up only the recent orders and overwrites those two rows.', tag: { totals: 'every 10 s' } },
          { from: 'dash', to: 'api', label: 'sales chart?', note: 'The dashboard can now ask every 20 seconds, because the answer is cheap.' },
          { from: 'api', to: 'totals', label: 'read totals', note: 'The API reads one ready-made row per day.' },
          { from: 'totals', to: 'api', label: 'about 1,100 rows', kind: 'response', note: 'Three years of days is a tiny amount to read.', set: { totals: 'good' } },
          { from: 'api', to: 'dash', label: 'chart', kind: 'response', note: 'The heavy count is gone, so checkout no longer stalls for it.', set: { db: 'good' }, tag: { db: 'light work' } },
        ],
      },
    },
    {
      id: 'own-server',
      text: 'Give the dashboard an API server of its own, apart from checkout',
      correct: false,
      why: 'A separate server helps when the chart uses up the API’s processor or memory. Here the 40 seconds of work happen inside Postgres, and both servers still ask that one database.',
      flow: {
        label: 'A second API server sends the same heavy count to the same database',
        w: 24,
        h: 11,
        nodes: [owner, dash, api, { ...db, tone: 'hot' }, { ...api, id: 'api2', label: 'chart API', y: 8.2 }],
        hops: [
          { from: 'dash', to: 'api2', label: 'sales chart?', note: 'The dashboard now talks to its own server.' },
          { from: 'api2', to: 'db', label: 'sum all orders', kind: 'data', note: 'The new server asks for the same count.', tag: { db: '40 s' } },
          { from: 'api', to: 'db', label: 'checkout', note: 'Checkout has a server to itself, but not a database to itself.', tag: { db: 'checkout waits' } },
          { from: 'db', to: 'api2', label: 'sales per day', kind: 'response', note: 'The same work was done in the same place.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shopkeeper who wants to know the year’s sales does not recount every receipt each minute. Each day’s total is written in a notebook once, and only today’s page is still being updated.',
  costs:
    'There is now a second copy of the figures to keep right: if an order older than two days is edited, its stored total stays wrong until that day is added up again. The first fill reads every order, so run it at a quiet hour. A read copy of the database would also protect checkout, though the chart would still be slow to build and could lag a little.',
  lesson: { track: 'system-design', slug: 'design-analytics-dashboard' },
  bottleneck: 'db',
};
