import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'shop staff', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 3.5, kind: 'db' };

export const queryPerRow: Scenario = {
  id: 'query-per-row',
  title: 'A slow list made of fast queries',
  situation:
    'The staff page with the latest 100 orders and their items takes half a second, and longer as the page grows. The query log shows 101 queries for one page view. Each takes 1 ms inside Postgres, plus 4 ms to travel there and back, and CPU is low everywhere.',
  question: 'Every query is fast, yet the page is slow. What do you change?',
  problem: {
    label: 'The API asks for 100 orders and then asks once more for each order, 101 round trips in all',
    w: 24,
    h: 10,
    nodes: [staff, api, db],
    hops: [
      { from: 'staff', to: 'api', label: 'GET /admin/orders', note: 'Someone on the team opens the order list.' },
      { from: 'api', to: 'db', label: 'latest 100 orders', kind: 'data', note: 'Query 1 fetches the list.' },
      { from: 'db', to: 'api', label: '100 orders', kind: 'response', note: 'Now the code loops over them.' },
      { from: 'api', to: 'db', label: 'items of one order', kind: 'data', note: 'For each order it asks for the items, and waits for the answer before the next.', tag: { db: 'x 100' } },
      { at: 'api', note: '101 round trips of about 5 ms each add up to about half a second, mostly spent travelling.', set: { api: 'hot' }, tag: { api: '101 queries' } },
      { from: 'api', to: 'staff', label: 'page, 0.5 s', kind: 'response', note: 'With 1,000 orders it would be 1,001 queries and about 5 seconds.' },
    ],
  },
  options: [
    {
      id: 'more-servers',
      text: 'Add more API servers',
      correct: false,
      why: 'More servers help when the API is short of CPU or too many requests arrive for it. Here one page view is slow on its own, with idle CPU. Whichever server takes it still makes 101 trips, one after another.',
      flow: {
        label: 'A new server makes the same 101 round trips, so a page view is as slow as before',
        w: 24,
        h: 10,
        nodes: [staff, { ...api, tone: 'hot' }, db, { ...api, id: 'api2', label: 'new server', y: 7.5 }],
        hops: [
          { from: 'staff', to: 'api2', label: 'GET /admin/orders', note: 'The page view now lands on the new server.' },
          { from: 'api2', to: 'db', label: '101 queries', kind: 'data', note: 'It runs the same loop.', tag: { api2: '101 queries' }, set: { api2: 'hot' } },
          { from: 'api2', to: 'staff', label: 'page, 0.5 s', kind: 'response', note: 'No faster.' },
          { from: 'staff', to: 'api', label: 'GET /admin/orders', note: 'The old server is no different.' },
          { from: 'api', to: 'db', label: '101 queries', kind: 'data', note: 'You pay for one more server and each page is as slow.', tag: { api: 'still 101' } },
        ],
      },
    },
    {
      id: 'bigger-pool',
      text: 'Raise each server’s connection pool from 10 to 30',
      correct: false,
      why: 'A bigger pool can help when requests queue for a free connection and Postgres has room to spare. This loop runs one query at a time, so one page view uses one connection at a time. The extra connections are never even opened.',
      flow: {
        label: 'The pool grows but the loop still uses one connection at a time',
        w: 24,
        h: 10,
        nodes: [staff, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'api', note: 'Each server’s pool may now hold 30 connections instead of 10.', tag: { api: 'pool of 30' } },
          { from: 'staff', to: 'api', label: 'GET /admin/orders', note: 'The same page is opened.' },
          { from: 'api', to: 'db', label: 'query, wait, repeat', kind: 'data', note: 'Each query still waits for the one before it.', tag: { db: '1 at once' } },
          { from: 'api', to: 'staff', label: 'page, 0.5 s', kind: 'response', note: '101 trips take as long as they did.', tag: { api: 'still 101' } },
        ],
      },
    },
    {
      id: 'one-join',
      text: 'Fetch the orders and their items together in one joined query',
      correct: true,
      why: 'One query joins the latest 100 orders to their items, so there is one round trip and the app groups the rows. Limit the orders first, not the joined rows, and use a LEFT JOIN if an order can have no items. Two queries, the second for all the items at once, work just as well.',
      flow: {
        label: 'One joined query returns the orders and their items in a single round trip',
        w: 24,
        h: 10,
        nodes: [staff, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'staff', to: 'api', label: 'GET /admin/orders', note: 'The same page is opened.' },
          { from: 'api', to: 'db', label: 'orders JOIN items', kind: 'data', note: 'The database pairs each order with its items, which it can do close to the data.' },
          { from: 'db', to: 'api', label: '300 rows', kind: 'response', note: 'About 3 items per order, all in one reply.', set: { api: 'good' }, tag: { api: '1 query' } },
          { at: 'api', note: 'The code groups the rows back into 100 orders in memory.' },
          { from: 'api', to: 'staff', label: 'page, fast', kind: 'response', note: 'Most of the waiting is gone, because it was travel time.' },
        ],
      },
    },
  ],
  explainSimply:
    'You need 100 things from the supermarket. Driving there once for each thing is slow, even if finding it takes seconds. Take the whole list and drive once.',
  costs:
    'The query is a little harder to write, order details repeat on every item row, and the app has to group the rows back into orders.',
  lesson: { track: 'backend', slug: 'joins' },
  bottleneck: 'api',
};
