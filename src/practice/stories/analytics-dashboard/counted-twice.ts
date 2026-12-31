import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const queue: FlowNode = { id: 'queue', label: 'queue', sub: 'sale events', x: 0.3, y: 3.5, w: 4, h: 2, kind: 'queue' };
const worker: FlowNode = { id: 'worker', label: 'counter job', x: 8, y: 3.5, w: 4, h: 2, kind: 'worker' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 15, y: 3.5, w: 3.5, h: 2, kind: 'db' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 19.5, y: 8.2, w: 4, h: 2, kind: 'client' };

export const countedTwice: Scenario = {
  id: 'counted-twice',
  title: 'More sales than orders',
  situation:
    'A live counter on the dashboard adds 1 for every sale event that a job takes from a queue. After a night of network trouble it shows 1,262 sales, while the orders table holds 1,240. The logs show 22 events delivered a second time, because the job’s “done” reply to the queue was lost.',
  question: 'No sale may be missed, and none may add to the figure more than once. What do you change?',
  problem: {
    label: 'A lost reply makes the queue deliver a sale event again, and the counter adds it twice',
    w: 24,
    h: 11,
    nodes: [queue, worker, db, dash],
    hops: [
      { from: 'queue', to: 'worker', label: 'sale #501', kind: 'event', note: 'The queue hands the job one sale.' },
      { from: 'worker', to: 'db', label: 'count + 1', kind: 'data', note: 'The job adds it to the counter.', tag: { db: 'counted' } },
      { from: 'worker', to: 'queue', label: 'done (lost)', kind: 'error', note: 'The reply is lost on the bad network, so the queue never hears that the work is finished.' },
      { from: 'queue', to: 'worker', label: 'sale #501', kind: 'event', note: 'To be safe, the queue delivers the same event again.' },
      { from: 'worker', to: 'db', label: 'count + 1', kind: 'data', note: 'Nothing tells the job it has done this one, so one sale is now two.', tag: { db: 'twice' } },
      { from: 'db', to: 'dash', label: '1,262', kind: 'response', note: 'The counter is 22 higher than the real number of sales.', set: { dash: 'hot' }, tag: { dash: '22 too many' } },
    ],
  },
  options: [
    {
      id: 'send-once',
      text: 'Tell the queue to send each event once and never send it again',
      correct: false,
      why: 'This is fine for figures where a few gaps do not matter, and it does end the double counting. But an event that fails on the way, or reaches a job that crashes, is then gone for good. The counter would drift too low instead.',
      flow: {
        label: 'With no second delivery, a sale lost to a crash is never counted',
        w: 24,
        h: 11,
        nodes: [queue, worker, db, { ...dash, tone: 'hot' }],
        hops: [
          { from: 'queue', to: 'worker', label: 'sale #502', kind: 'event', note: 'The queue sends the sale and forgets it.', tag: { queue: 'forgotten' } },
          { at: 'worker', note: 'The job restarts before it has added the sale.', set: { worker: 'down' }, tag: { worker: 'crashed' } },
          { at: 'queue', note: 'No copy is kept, so nothing is sent again.' },
          { from: 'db', to: 'dash', label: 'count too low', kind: 'error', note: 'A real sale is missing from the counter.', tag: { dash: 'sale missing' } },
        ],
      },
    },
    {
      id: 'same-contents',
      text: 'Skip a sale that matches the price and items of a recent one',
      correct: false,
      why: 'Matching on contents can catch a repeat when events carry nothing that identifies them. In a shop, two people buying the same mug for the same price within a minute is normal. Real sales would be thrown away.',
      flow: {
        label: 'Two different shoppers buy the same item and the second sale is wrongly skipped',
        w: 24,
        h: 11,
        nodes: [queue, worker, db, { ...dash, tone: 'hot' }],
        hops: [
          { from: 'queue', to: 'worker', label: 'mug, €12', kind: 'event', note: 'One shopper buys a mug.' },
          { from: 'worker', to: 'db', label: 'count + 1', kind: 'data', note: 'It is counted.' },
          { from: 'queue', to: 'worker', label: 'mug, €12', kind: 'event', note: 'Seconds later another shopper buys the same mug.' },
          { at: 'worker', note: 'It looks like a repeat, so the job drops a real sale.', tag: { worker: 'skipped' } },
          { from: 'db', to: 'dash', label: 'count too low', kind: 'error', note: 'Popular items now lose the most sales.', tag: { dash: 'sales missing' } },
        ],
      },
    },
    {
      id: 'event-ids',
      text: 'Save each event’s id with the count, and skip any id seen before',
      correct: true,
      why: 'Give each sale event an id that stays the same on every delivery. In one transaction, insert the id into a table with a unique constraint and add 1 to the counter. A repeat fails the insert, so nothing is added, and the job still replies “done”.',
      flow: {
        label: 'The event id is stored with the count, so the second delivery changes nothing',
        w: 24,
        h: 11,
        nodes: [queue, worker, db, { ...dash, tone: 'hot' }],
        hops: [
          { from: 'queue', to: 'worker', label: 'sale #501', kind: 'event', note: 'The first delivery arrives.' },
          { from: 'worker', to: 'db', label: 'id 501 + count', kind: 'data', note: 'The id and the addition are saved together, or neither is.', tag: { db: '501 stored' } },
          { from: 'queue', to: 'worker', label: 'sale #501', kind: 'event', note: 'The reply was lost, so the event comes again.' },
          { from: 'worker', to: 'db', label: 'id 501 again', kind: 'data', note: 'The database refuses the repeated id, and the whole transaction is undone.', tag: { db: 'refused' } },
          { from: 'worker', to: 'queue', label: 'done', kind: 'response', note: 'The job confirms the repeat, so the queue stops sending it.' },
          { from: 'db', to: 'dash', label: 'one per sale', kind: 'response', note: 'Each sale is now in the counter exactly once.', set: { dash: 'good' }, tag: { dash: 'matches' } },
        ],
      },
    },
  ],
  explainSimply:
    'A doorman ticks guests off a list by ticket number. If the same ticket is shown twice, he sees the tick and does not count a second guest, even though two guests may well be wearing the same coat.',
  costs:
    'The table of ids grows with every sale, so clear it out only after longer than the queue could ever resend. The fix does not repair the 22 extra already counted: set the counter once from the orders table, at a quiet moment.',
  lesson: { track: 'system-design', slug: 'idempotency-end-to-end' },
  bottleneck: 'dash',
};
