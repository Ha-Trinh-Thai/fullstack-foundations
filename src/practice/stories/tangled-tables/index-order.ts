import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 8, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '30M orders', x: 19, y: 3.5, kind: 'db' };

export const indexOrder: Scenario = {
  id: 'index-order',
  title: '“My orders” crawls despite an index',
  situation:
    'One shopper’s “My orders” page, which shows her newest 20 orders, takes 3 seconds, although the index on `(created_at, user_id)` covers both columns in the query and was rebuilt last night. She last ordered eight months ago, and 4,000,000 newer orders by other people have arrived since. The query plan shows Postgres walking that index from the newest entry, passing over everyone else’s.',
  question: 'What do you change so that this page is fast?',
  problem: {
    label: 'Postgres walks the index from the newest order and passes millions of other shoppers’ entries first',
    w: 24,
    h: 10,
    nodes: [shopper, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'my orders', note: 'The shopper opens her order history.' },
      { from: 'api', to: 'db', label: 'her newest 20', kind: 'data', note: 'The query is `WHERE user_id = 7 ORDER BY created_at DESC LIMIT 20`.' },
      { at: 'db', note: 'The index is sorted by date first, so her entries are scattered among everyone’s.', tag: { db: 'walks by date' } },
      { at: 'db', note: 'It passes 4,000,000 newer entries before it meets the first one of hers.', set: { db: 'hot' }, tag: { db: '4M passed' } },
      { from: 'db', to: 'api', label: '20 orders', kind: 'response', note: 'The 20 rows arrive after 3 seconds.', tag: { db: '3 s' } },
    ],
  },
  options: [
    {
      id: 'date-index',
      text: 'Add a second index that holds only the order date',
      correct: false,
      why: 'An index on the date helps questions about a period, such as all orders from last week. For one shopper it has the same problem: it is still in date order across everyone. Postgres would still pass millions of other orders to find hers.',
      flow: {
        label: 'A date index is still ordered across all shoppers, so the same long walk remains',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build the new index. It lists all orders by date.', tag: { db: 'new index' } },
          { from: 'api', to: 'db', label: 'her newest 20', kind: 'data', note: 'The same query arrives.' },
          { at: 'db', note: 'Nothing in this index gathers one shopper’s orders together.', tag: { db: '4M passed' } },
          { from: 'db', to: 'api', label: '20 orders', kind: 'response', note: 'The page is no faster, and every new order now updates one more index.', tag: { db: 'still slow' } },
        ],
      },
    },
    {
      id: 'rebuild',
      text: 'Rebuild the index that covers both columns',
      correct: false,
      why: 'Rebuilding can help an index that has grown bloated after many changes. This one was rebuilt last night, so it is compact already. A rebuild keeps the same sort order, and that order is what causes the long walk.',
      flow: {
        label: 'The rebuilt index is sorted the same way, so Postgres walks the same entries',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You rebuild it. The entries come out in the same order as before.', tag: { db: 'rebuilt' } },
          { from: 'api', to: 'db', label: 'her newest 20', kind: 'data', note: 'The same query arrives.' },
          { at: 'db', note: 'The walk starts at the newest order again.', tag: { db: '4M passed' } },
          { from: 'db', to: 'api', label: '20 orders', kind: 'response', note: 'It still takes about 3 seconds.', tag: { db: '3 s' } },
        ],
      },
    },
    {
      id: 'customer-first',
      text: 'Put the customer before the date in the index',
      correct: true,
      why: 'An index on `(user_id, created_at)` keeps each shopper’s orders together, already in date order. Postgres jumps to her newest one and reads 20 entries. Build it in a way that does not block new orders, which a later scenario covers, then drop the old one. From version 18 Postgres can skip over a first column, but that pays off only when it has few different values, and order times have many.',
      flow: {
        label: 'With the customer first, Postgres jumps to her orders and reads only twenty entries',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build `(user_id, created_at)` while orders keep arriving.', tag: { db: 'new index' } },
          { from: 'shop', to: 'api', label: 'my orders', note: 'The shopper opens the page again.' },
          { from: 'api', to: 'db', label: 'her newest 20', kind: 'data', note: 'The query itself has not changed.' },
          { at: 'db', note: 'It jumps to the end of her entries and reads backwards, 20 of them.', set: { db: 'good' }, tag: { db: '20 read' } },
          { from: 'db', to: 'api', label: '20 orders', kind: 'response', note: 'The answer takes milliseconds.', tag: { db: 'few ms' } },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine a pile of receipts sorted by date. To find your own, you leaf through everyone else’s. Sort them into one folder per person, newest on top, and you just take the top 20.',
  costs:
    'Building the index takes time and disk space. Once the old one is dropped, queries that filter by date alone lose their index, so check for them first and add a date index if they need one.',
  lesson: { track: 'backend', slug: 'indexes' },
  bottleneck: 'db',
};
