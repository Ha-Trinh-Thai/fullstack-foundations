import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };

export const doubledRevenue: Scenario = {
  id: 'doubled-revenue',
  title: 'Money that never arrived',
  situation:
    'The dashboard gets two figures, value of items sold and money received, from one query that joins each order to its items and to its payments. An order for two €20 items, paid as two payments of €20, becomes 4 rows and shows €80 in both figures instead of €40. Orders with one item and one payment show the right amounts.',
  question: 'Both figures must be right for every order. What do you do?',
  problem: {
    label: 'Joining two items and two payments to one order makes four rows, so both sums are doubled',
    w: 24,
    h: 8,
    nodes: [owner, dash, api, db],
    hops: [
      { from: 'dash', to: 'api', label: 'sales figures?', note: 'The dashboard asks for items sold and money received.' },
      { from: 'api', to: 'db', label: 'one joined query', kind: 'data', note: 'The query attaches both the items and the payments to each order.' },
      { at: 'db', note: 'Each of the 2 items is paired with each of the 2 payments, which makes 4 rows for one order.', tag: { db: '4 rows' } },
      { from: 'db', to: 'api', label: '€80 and €80', kind: 'response', note: 'Adding up 4 rows of €20 gives €80, for items and for payments alike.' },
      { from: 'api', to: 'dash', label: '€80 and €80', kind: 'response', note: 'The order was worth €40, and €40 was paid.', set: { dash: 'hot' }, tag: { dash: '€80, not €40' } },
    ],
  },
  options: [
    {
      id: 'distinct-sum',
      text: 'Use `SUM(DISTINCT ...)`, so each different amount counts once',
      correct: false,
      why: '`DISTINCT` is handy for counting different order ids in joined rows. On money it compares amounts, not payments: the two real payments of €20 look the same, so only €20 is counted.',
      flow: {
        label: 'Summing only different amounts counts two equal payments as one',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'SUM(DISTINCT)', kind: 'data', note: 'The query keeps each different value once.' },
          { at: 'db', note: 'All 4 rows say €20, so a single €20 is left in each sum.', tag: { db: 'one €20 left' } },
          { from: 'db', to: 'api', label: '€20 and €20', kind: 'response', note: 'Two real items and two real payments have vanished.' },
          { from: 'api', to: 'dash', label: '€20 and €20', kind: 'response', note: 'The figures were too high and are now too low.', tag: { dash: '€20, not €40' } },
        ],
      },
    },
    {
      id: 'separate-sums',
      text: 'Total the items and the payments separately, then join the totals',
      correct: true,
      why: 'Sum the items per order in one subquery and the payments per order in another, so each gives at most one row per order. Joining those to the order cannot multiply anything. Use `LEFT JOIN` and `COALESCE`, so an unpaid order still appears with €0 received.',
      flow: {
        label: 'Items and payments are each summed per order before the totals are joined',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'two subqueries', kind: 'data', note: 'Each list is added up on its own, grouped by order.' },
          { at: 'db', note: 'The order now has one items total of €40 and one payments total of €40.', tag: { db: '1 row each' } },
          { from: 'db', to: 'api', label: '€40 and €40', kind: 'response', note: 'One row joined to one row stays one row.' },
          { from: 'api', to: 'dash', label: '€40 and €40', kind: 'response', note: 'Both figures match what was sold and paid.', set: { dash: 'good' }, tag: { dash: '€40 and €40' } },
        ],
      },
    },
    {
      id: 'halve',
      text: 'Divide both figures by two, as the joined rows count them twice',
      correct: false,
      why: 'Halving does fix this one order, which makes it tempting. An order with one item and one payment is already right and would now show half, and an order paid in three parts would still show too much for items.',
      flow: {
        label: 'Halving fixes one order but halves the figures of simple orders',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { at: 'api', note: 'The API divides each figure by two.', tag: { api: 'divides by 2' } },
          { from: 'api', to: 'db', label: 'one joined query', kind: 'data', note: 'The rows are multiplied just as before.' },
          { from: 'db', to: 'api', label: 'mixed sums', kind: 'response', note: 'Each order is multiplied by its own number, often by one.' },
          { from: 'api', to: 'dash', label: 'halved sums', kind: 'response', note: 'A plain €30 order now shows as €15.', tag: { dash: '€15, not €30' } },
        ],
      },
    },
  ],
  explainSimply:
    'You have two shirts and two receipts for paying them. If you write down every shirt next to every receipt you get four lines, and adding up those lines counts your money twice. Add the shirts and the receipts on separate lists instead.',
  costs:
    'The query is longer, with a subquery for each list. On a large table, limit both subqueries to the orders in the chart’s date range, or they may add up far more rows than the chart needs. Choose those orders by order date, not payment date, or an order paid later looks unpaid.',
  lesson: { track: 'backend', slug: 'joins' },
  bottleneck: 'dash',
};
