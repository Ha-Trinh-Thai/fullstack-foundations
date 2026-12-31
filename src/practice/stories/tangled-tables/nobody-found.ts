import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'shop staff', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'users, orders', x: 19, y: 3.5, kind: 'db' };

export const nobodyFound: Scenario = {
  id: 'nobody-found',
  title: 'The list that emptied itself',
  situation:
    'A list of customers without orders uses `WHERE id NOT IN (SELECT user_id FROM orders)`, and on Monday it showed 60,000 people. On Tuesday staff saved a real counter sale with no customer, so its `user_id` is empty (`NULL`), and more such sales will follow. Since then the list shows nobody, although those 60,000 have still not ordered.',
  question: 'How should the query be written so that the list is right again?',
  problem: {
    label: 'One order with an empty customer id makes the whole list of customers without orders come back empty',
    w: 24,
    h: 10,
    nodes: [staff, api, db],
    hops: [
      { from: 'staff', to: 'api', label: 'who to invite', note: 'Staff want to send a first-order voucher.' },
      { from: 'api', to: 'db', label: 'NOT IN list', kind: 'data', note: 'The inner query now returns customer ids and one `NULL`.' },
      { at: 'db', note: 'To say an id is not in the list, it must differ from every value. Compared with `NULL` the answer is unknown, never true.', set: { db: 'hot' }, tag: { db: 'unknown' } },
      { from: 'db', to: 'api', label: '0 rows', kind: 'response', note: 'No customer passes, and no error is raised.' },
      { from: 'api', to: 'staff', label: 'empty list', kind: 'error', note: 'Staff think everyone has ordered.' },
    ],
  },
  options: [
    {
      id: 'not-exists',
      text: 'Ask with `NOT EXISTS` about each customer',
      correct: true,
      why: 'Write `WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id)`, with `users u` outside. For each customer it asks one yes-or-no question: is there an order with this id? The counter sale matches nobody, so it changes no answer, however many more arrive. The lesson’s `LEFT JOIN` with `WHERE o.id IS NULL` finds the same people.',
      flow: {
        label: 'Each customer is checked for a matching order, and the order without a customer matches nobody',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'NOT EXISTS', kind: 'data', note: 'The database looks for orders that carry each customer’s id.' },
          { at: 'db', note: 'The empty `user_id` equals no id, so that sale is simply never a match.', tag: { db: 'yes or no' } },
          { from: 'db', to: 'api', label: '60,000 rows', kind: 'response', note: 'Everyone with no order comes back.', set: { db: 'good' }, tag: { db: 'list back' } },
          { from: 'api', to: 'staff', label: 'right list', kind: 'response', note: 'The vouchers can go out.' },
        ],
      },
    },
    {
      id: 'distinct-ids',
      text: 'Add `DISTINCT` to the ids taken from the orders',
      correct: false,
      why: '`DISTINCT` is handy when repeated values get in your way, and it does shorten this inner list. It keeps one of each value, and `NULL` is one of them. The comparison with that `NULL` is still unknown for every customer.',
      flow: {
        label: 'The shorter list of ids still holds the empty value, so no customer passes',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'DISTINCT ids', kind: 'data', note: 'Each id now appears once in the inner list.' },
          { at: 'db', note: 'One `NULL` is left among them.', tag: { db: 'NULL stays' } },
          { from: 'db', to: 'api', label: '0 rows', kind: 'response', note: 'Every customer is still unknown.' },
          { from: 'api', to: 'staff', label: 'empty list', kind: 'error', note: 'Nothing has changed for the staff.' },
        ],
      },
    },
    {
      id: 'outer-not-null',
      text: 'Require `id IS NOT NULL` on the customers too',
      correct: false,
      why: 'Filtering out empty values is the right instinct, and the same test on `user_id` inside the inner query would work. Here it is on the wrong side. A customer’s `id` is the primary key and is never empty, so this removes nothing.',
      flow: {
        label: 'The filter is on the customers, which have no empty ids, so the inner list is unchanged',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'extra filter', kind: 'data', note: 'The new test looks at each customer’s own id.' },
          { at: 'db', note: 'All ids pass it. The orders are not filtered at all.', tag: { db: 'NULL stays' } },
          { from: 'db', to: 'api', label: '0 rows', kind: 'response', note: 'The comparison fails exactly as before.' },
          { from: 'api', to: 'staff', label: 'empty list', kind: 'error', note: 'The list is still blank.' },
        ],
      },
    },
  ],
  explainSimply:
    'Asked whether you are missing from a guest list with one smudged name, a careful clerk says “I cannot be sure” to everyone whose name is not plainly there. Ask instead whether anything on the list is clearly yours.',
  costs:
    'The query is a little longer, and on a large table check its plan, as an index on `orders.user_id` may help. Sales without a customer still belong to nobody, so someone who only bought at the counter is listed as never having ordered.',
  lesson: { track: 'backend', slug: 'joins' },
  bottleneck: 'db',
};
