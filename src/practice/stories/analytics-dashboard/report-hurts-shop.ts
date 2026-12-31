import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 8, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'main', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };
const shop: FlowNode = { id: 'shop', label: 'shopper', x: 8, y: 8.2, w: 3.5, h: 2, kind: 'client' };

export const reportHurtsShop: Scenario = {
  id: 'report-hurts-shop',
  title: 'Slow checkouts at seven',
  situation:
    'At 07:00 each day a report ranks customers from three years of orders and every item in them, and runs for 5 minutes. Meanwhile checkout rises from 0.3 to 4 seconds: the report keeps the database disk 100% busy, although its sorting fits in memory and checkout’s queries already use indexes. The owner is happy with figures up to the night before.',
  question: 'The report must stay, at the same hour. What do you change?',
  problem: {
    label: 'The morning report reads three years of orders from the database that checkout uses',
    w: 24,
    h: 11,
    nodes: [owner, api, db, shop],
    hops: [
      { from: 'owner', to: 'api', label: '07:00 report', note: 'The daily report starts.' },
      { from: 'api', to: 'db', label: 'read 3 years', kind: 'data', note: 'All 6 million orders and their items are read from disk.', tag: { db: 'disk 100%' } },
      { from: 'shop', to: 'api', label: 'pay', note: 'A shopper checks out while the report runs.' },
      { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'Checkout needs the same disk and has to queue for it.', set: { db: 'hot' } },
      { from: 'api', to: 'shop', label: 'after 4 s', kind: 'error', note: 'The shopper waits more than ten times as long as usual.', tag: { shop: '4 s' } },
    ],
  },
  options: [
    {
      id: 'more-memory',
      text: 'Give the report query ten times as much memory to work in',
      correct: false,
      why: 'More working memory helps a query whose sorting or grouping spills onto the disk. This one already sorts in memory. Its time goes into reading three years of rows, and it has just as many to read.',
      flow: {
        label: 'More working memory does not reduce the rows the report reads from disk',
        w: 24,
        h: 11,
        nodes: [owner, api, { ...db, tone: 'hot' }, shop],
        hops: [
          { at: 'db', note: 'The report may now use far more memory for sorting, which it did not need.', tag: { db: 'more memory' } },
          { from: 'api', to: 'db', label: 'read 3 years', kind: 'data', note: 'The same orders and items still come off the disk.', tag: { db: 'disk 100%' } },
          { from: 'api', to: 'shop', label: 'after 4 s', kind: 'error', note: 'Checkout queues for the disk as before.', tag: { shop: '4 s' } },
        ],
      },
    },
    {
      id: 'second-database',
      text: 'Run the report on a second, read-only copy of the database',
      correct: true,
      why: 'Set up a replica: a second Postgres server, with its own disk, that receives every change from the main one. The report only reads, so it can run there, and checkout no longer shares a disk with it. The copy may lag a little, which does not matter for figures up to last night.',
      flow: {
        label: 'The report reads from a replica with its own disk, while checkout uses the main database',
        w: 24,
        h: 11,
        nodes: [owner, api, { ...db, tone: 'hot' }, shop, { id: 'copy', label: 'read copy', sub: 'own disk', x: 19.5, y: 8.2, w: 4, h: 2, kind: 'db' }],
        hops: [
          { from: 'db', to: 'copy', label: 'changes', kind: 'data', note: 'The main database streams each change to the copy all day.', tag: { copy: 'up to date' } },
          { from: 'api', to: 'copy', label: 'read 3 years', kind: 'data', note: 'At 07:00 the report reads the copy, and only the copy’s disk is busy.', tag: { copy: 'disk 100%' } },
          { from: 'shop', to: 'api', label: 'pay', note: 'A shopper checks out during the report.' },
          { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'The main disk is free for checkout.', set: { db: 'good' } },
          { from: 'api', to: 'shop', label: 'in 0.3 s', kind: 'response', note: 'Checkout is as quick as at any other hour.', tag: { shop: '0.3 s' } },
        ],
      },
    },
    {
      id: 'more-indexes',
      text: 'Add more indexes on the tables that checkout reads and writes',
      correct: false,
      why: 'An index is the right cure when a checkout query searches a whole table for a few rows. These queries already use indexes and are quick at every other hour. They are waiting for a busy disk, and extra indexes make each new order cost more to save.',
      flow: {
        label: 'More indexes add work to each order while the disk is still busy',
        w: 24,
        h: 11,
        nodes: [owner, api, { ...db, tone: 'hot' }, shop],
        hops: [
          { from: 'api', to: 'db', label: 'read 3 years', kind: 'data', note: 'The report reads just as much as before.', tag: { db: 'disk 100%' } },
          { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'Each new order now has more indexes to update on the same busy disk.' },
          { from: 'api', to: 'shop', label: 'after 4 s', kind: 'error', note: 'The wait is no shorter.', tag: { shop: '4 s or more' } },
        ],
      },
    },
  ],
  explainSimply:
    'A clerk who counts the whole stockroom at opening time gets in the way of the people serving customers. Let the clerk count in a second stockroom that is kept stocked the same way, and the counter stays clear.',
  costs:
    'A second server costs money, and you have to watch how far behind it falls. Postgres may also cancel a long query on a copy when incoming changes clash with it, so let the copy wait longer (`max_standby_streaming_delay`), at the price of more lag. The report itself is no faster.',
  lesson: { track: 'system-design', slug: 'replication' },
  bottleneck: 'db',
};
