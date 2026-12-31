import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'shop staff', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'orders', x: 19, y: 3.5, kind: 'db' };

export const latestOrder: Scenario = {
  id: 'latest-order',
  title: 'An order that never happened',
  situation:
    'The staff list should have exactly one line for each customer who has ordered, with the date and total of their last order. Mia ordered for 90.00 in May and for 20.00 in June, and the list says June, 90.00. The query reads a view (a saved query) with the total of each order, makes one group per customer, and takes `max(created_at)` and `max(total_cents)` from each group.',
  question: 'How should the query be written instead?',
  problem: {
    label: 'The two highest values are picked separately, so the June date is shown with the May total',
    w: 24,
    h: 10,
    nodes: [staff, api, db],
    hops: [
      { from: 'staff', to: 'api', label: 'last orders', note: 'Someone opens the list.' },
      { from: 'api', to: 'db', label: 'GROUP BY customer', kind: 'data', note: 'The query makes one group of orders for each customer.' },
      { at: 'db', note: 'From Mia’s group it takes the latest date, June, and separately the highest total, 90.00.', set: { db: 'hot' }, tag: { db: 'mixed up' } },
      { from: 'db', to: 'api', label: 'June, 90.00', kind: 'response', note: 'One line per customer, but hers matches no real order.' },
      { from: 'api', to: 'staff', label: 'wrong list', kind: 'error', note: 'Staff believe Mia spent 90.00 in June.' },
    ],
  },
  options: [
    {
      id: 'row-number',
      text: 'Number each customer’s orders from the newest and keep number one',
      correct: true,
      why: 'In a CTE (a named first step), use `row_number()` with `PARTITION BY user_id ORDER BY created_at DESC, id DESC`, then keep the rows numbered 1. Each kept row is one real order, so its date and total belong together. The `id` picks a clear winner when two orders share a time.',
      flow: {
        label: 'Each customer’s orders are numbered from newest, and the first one is returned whole',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'number, keep 1', kind: 'data', note: 'The numbering starts again at 1 for every customer.' },
          { at: 'db', note: 'For Mia, June is number 1 and May is number 2.', tag: { db: 'June is 1' } },
          { from: 'db', to: 'api', label: 'June, 20.00', kind: 'response', note: 'The whole June row comes back, date and total together.', set: { db: 'good' }, tag: { db: 'one real row' } },
          { from: 'api', to: 'staff', label: 'right list', kind: 'response', note: 'Every customer who has ordered appears once.' },
        ],
      },
    },
    {
      id: 'group-total',
      text: 'Group by customer and total, and take the latest date of each',
      correct: false,
      why: 'Grouping by two things is right when you want one line for each pair, such as the last time someone spent each amount. Mia has two different totals, so she gets two lines. The list needs one line per customer.',
      flow: {
        label: 'Grouping by the total as well gives Mia one line for May and another for June',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'GROUP BY both', kind: 'data', note: 'Now each group is one customer with one total.' },
          { at: 'db', note: '90.00 and 20.00 are different totals, so Mia has two groups.', tag: { db: '2 groups' } },
          { from: 'db', to: 'api', label: 'May and June', kind: 'response', note: 'Both lines are real, but only one is her last order.' },
          { from: 'api', to: 'staff', label: 'Mia twice', kind: 'error', note: 'Customers with several totals repeat down the list.' },
        ],
      },
    },
    {
      id: 'limit-one',
      text: 'Sort all the orders by date, newest first, and take one row',
      correct: false,
      why: 'Sorting and taking one row is a good way to find the last order of one chosen customer, or of the whole shop. It returns a single row in total. The list needs one for each customer.',
      flow: {
        label: 'The sorted query returns only the newest order in the shop',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'newest, LIMIT 1', kind: 'data', note: 'The query sorts every order, with no groups at all.' },
          { at: 'db', note: 'The limit applies to the whole result, not to each customer.', tag: { db: '1 row' } },
          { from: 'db', to: 'api', label: 'one order', kind: 'response', note: 'Its figures are real, but it is the only one.' },
          { from: 'api', to: 'staff', label: 'one line', kind: 'error', note: 'The other customers have disappeared.' },
        ],
      },
    },
  ],
  explainSimply:
    'Asked for your latest holiday photo, you would not take the date from one picture and the view from another. Line up each person’s photos from newest to oldest and hand over the whole top one.',
  costs:
    'The query is longer, and the database numbers every order before it throws most of them away. On a large table, measure it: an index on customer and date may help.',
  lesson: { track: 'backend', slug: 'sql-window-functions' },
  bottleneck: 'db',
};
