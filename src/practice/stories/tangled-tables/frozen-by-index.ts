import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 1, w: 3.5, kind: 'client' };
const job: FlowNode = { id: 'job', label: 'migration', x: 0.3, y: 6.5, w: 3.5, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 1, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '30M orders', x: 19, y: 3.5, kind: 'db' };

export const frozenByIndex: Scenario = {
  id: 'frozen-by-index',
  title: 'Six minutes without new orders',
  situation:
    'At noon a migration ran a plain `CREATE INDEX` on the `orders` table, which has 30 million rows. For 6 minutes pages could still read orders, but no new order could be saved. A second index, on `courier_id`, is due next week, and checkout must keep saving orders while it is added.',
  question: 'How do you add the second index?',
  problem: {
    label: 'While the index is built, the table is locked against writes, so new orders wait',
    w: 24,
    h: 10,
    nodes: [shopper, job, api, db],
    hops: [
      { from: 'job', to: 'db', label: 'CREATE INDEX', kind: 'data', note: 'The build gets its lock at once and keeps it until the index is finished.', tag: { db: 'writes locked' } },
      { from: 'shop', to: 'api', label: 'place order', note: 'A shopper checks out during lunch.' },
      { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'Saving the order needs to write to the locked table, so it waits.', set: { db: 'hot' }, tag: { db: 'INSERT waits' } },
      { at: 'db', note: 'Reads carry on. Every insert and update on `orders` waits for the whole 6 minutes.', tag: { db: '6 minutes' } },
      { from: 'api', to: 'shop', label: 'timed out', kind: 'error', note: 'The shopper gives up.' },
    ],
  },
  options: [
    {
      id: 'concurrently',
      text: 'Add it with `CONCURRENTLY`, outside a transaction',
      correct: true,
      why: '`CREATE INDEX CONCURRENTLY` builds the index while inserts and updates carry on. It refuses to run inside a transaction, so tell your migration tool to run this file without one. It takes longer than a plain build, and if it fails it leaves an invalid index that you must drop before trying again.',
      flow: {
        label: 'The index is built alongside normal work, and new orders are saved during the build',
        w: 24,
        h: 10,
        nodes: [shopper, job, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'job', to: 'db', label: 'build online', kind: 'data', note: 'This form does not lock out writes.', tag: { db: 'building' } },
          { from: 'shop', to: 'api', label: 'place order', note: 'A shopper checks out while the build runs.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'The order is saved straight away.', set: { db: 'good' }, tag: { db: 'writes flow' } },
          { from: 'api', to: 'shop', label: 'order placed', kind: 'response', note: 'Checkout behaves as usual.' },
          { at: 'db', note: 'The build reads the table twice and waits for older transactions, so it finishes later.', tag: { db: 'slower build' } },
        ],
      },
    },
    {
      id: 'lock-timeout',
      text: 'Set a 3 second `lock_timeout` before building it',
      correct: false,
      why: '`lock_timeout` is a wise guard for migrations: it stops one that is stuck waiting for a lock from holding up everyone behind it. It limits only the waiting. Once the build has its lock, it keeps it for as long as it runs.',
      flow: {
        label: 'The lock is granted at once, so the time limit never applies and orders wait as before',
        w: 24,
        h: 10,
        nodes: [shopper, job, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'job', to: 'db', label: 'timeout 3 s', kind: 'data', note: 'The limit is set, and the build asks for its lock.' },
          { at: 'db', note: 'The lock is free, so it is granted well within 3 seconds.', tag: { db: 'writes locked' } },
          { from: 'shop', to: 'api', label: 'place order', note: 'A shopper checks out.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'The insert waits for the build to end, however long that is.', tag: { db: 'INSERT waits' } },
          { from: 'api', to: 'shop', label: 'timed out', kind: 'error', note: 'Orders are lost again.' },
        ],
      },
    },
    {
      id: 'more-memory',
      text: 'Give the build far more memory, so it ends sooner',
      correct: false,
      why: 'Raising `maintenance_work_mem` can make an index build noticeably faster, which is worth having for a job in a quiet window. It does not change the lock. Orders would still wait for however long the faster build takes.',
      flow: {
        label: 'The build is shorter, but writes are still locked out until it ends',
        w: 24,
        h: 10,
        nodes: [shopper, job, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'job', to: 'db', label: 'more memory', kind: 'data', note: 'The same plain build starts with more memory for sorting.', tag: { db: 'writes locked' } },
          { from: 'shop', to: 'api', label: 'place order', note: 'A shopper checks out.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'The table is locked for writes, so the order waits.', tag: { db: 'INSERT waits' } },
          { from: 'api', to: 'shop', label: 'still stuck', kind: 'error', note: 'A few minutes less is still minutes without orders.' },
        ],
      },
    },
  ],
  explainSimply:
    'You can close a library to write its catalogue, or write it while people keep borrowing and then go round again for what changed. The second way takes longer, but the doors stay open.',
  costs:
    'The build is slower and cannot be rolled back as part of a transaction. Someone has to check that it finished, and remove the invalid index if it did not.',
  lesson: { track: 'backend', slug: 'migrations' },
  bottleneck: 'db',
};
