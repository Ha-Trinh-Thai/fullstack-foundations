import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'marketing', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'users, orders', x: 19, y: 3.5, kind: 'db' };

export const missingCustomers: Scenario = {
  id: 'missing-customers',
  title: '60,000 customers are missing',
  situation:
    'A report should show every customer with their number of orders, including 0. It uses `FROM users u JOIN orders o ON o.user_id = u.id`, groups by `u.id` and takes `count(*)`. The shop has 400,000 customers, but the report has only 340,000 lines, and the lowest number on it is 1.',
  question: 'What do you change so that all 400,000 appear with the right number?',
  problem: {
    label: 'Customers with no order match no row in the join, so they never reach the report',
    w: 24,
    h: 10,
    nodes: [staff, api, db],
    hops: [
      { from: 'staff', to: 'api', label: 'full report', note: 'Marketing asks for every customer.' },
      { from: 'api', to: 'db', label: 'JOIN, count', kind: 'data', note: 'The query pairs each customer with their orders, then groups the pairs.' },
      { at: 'db', note: 'A customer without orders makes no pair, so there is no group to count.', set: { db: 'hot' }, tag: { db: '60,000 gone' } },
      { from: 'db', to: 'api', label: '340,000 lines', kind: 'response', note: 'Every line that does appear is correct.' },
      { from: 'api', to: 'staff', label: 'short report', kind: 'error', note: 'The customers marketing most wants to reach are absent.' },
    ],
  },
  options: [
    {
      id: 'sort-count',
      text: 'Sort by the count, smallest first, to lift them up',
      correct: false,
      why: 'Sorting is a good way to bring the quietest customers to the top of a list. It only orders the rows the query already has. The 60,000 have no row, so the report now starts with people who ordered once.',
      flow: {
        label: 'Sorting moves the lowest counts to the top but adds no missing customer',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'ORDER BY count', kind: 'data', note: 'The same groups are now sorted.' },
          { at: 'db', note: 'The smallest group that exists holds one order.', tag: { db: 'starts at 1' } },
          { from: 'db', to: 'api', label: '340,000 lines', kind: 'response', note: 'The lines are the same, in a new order.' },
          { from: 'api', to: 'staff', label: 'no zeros', kind: 'error', note: 'Nobody with 0 is anywhere in the list.' },
        ],
      },
    },
    {
      id: 'left-count',
      text: 'Join with `LEFT JOIN` and count only the order ids',
      correct: true,
      why: 'A `LEFT JOIN` keeps every customer, filling the order columns with `NULL` when there is no order. `count(o.id)` skips those `NULL`s, so such a customer gets 0. `count(*)` would count the padded row and report 1.',
      flow: {
        label: 'Every customer is kept, and those without orders are counted as zero',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'LEFT JOIN', kind: 'data', note: 'All customers stay, with or without a matching order.' },
          { at: 'db', note: 'A customer with no order has one row whose `o.id` is empty.', tag: { db: 'counts 0' } },
          { from: 'db', to: 'api', label: '400,000 lines', kind: 'response', note: 'Each customer has one line.', set: { db: 'good' }, tag: { db: 'all here' } },
          { from: 'api', to: 'staff', label: 'full report', kind: 'response', note: 'The 60,000 show 0 orders.' },
        ],
      },
    },
    {
      id: 'having-zero',
      text: 'Add `HAVING count(*) >= 0` to let the zeros through',
      correct: false,
      why: '`HAVING` is the tool for keeping or dropping groups by their count, such as customers with five orders or more. It can only choose among groups that exist. A customer with no order never formed one.',
      flow: {
        label: 'Every existing group passes the condition, and no new group is made',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'HAVING >= 0', kind: 'data', note: 'The condition is checked after grouping.' },
          { at: 'db', note: 'All 340,000 groups pass. There is no group for anyone else.', tag: { db: 'same groups' } },
          { from: 'db', to: 'api', label: '340,000 lines', kind: 'response', note: 'The result is identical.' },
          { from: 'api', to: 'staff', label: 'short report', kind: 'error', note: 'The report is still short.' },
        ],
      },
    },
  ],
  explainSimply:
    'If you build a class list from the homework pile, pupils who handed nothing in are not on it. Start from the register instead, and write 0 beside anyone with no homework.',
  costs:
    'The report is longer and there is more to group. A later filter on orders, such as paid ones only, must go in the `ON` condition: in `WHERE` it would drop the customers with none again.',
  lesson: { track: 'backend', slug: 'joins' },
  bottleneck: 'db',
};
