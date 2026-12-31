import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ana: FlowNode = { id: 'ana', label: 'Ana', x: 0.3, y: 1, w: 3, kind: 'client' };
const ben: FlowNode = { id: 'ben', label: 'Ben', x: 0.3, y: 6.5, w: 3, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 8.5, y: 3.5, kind: 'server' };
const mug: FlowNode = { id: 'mug', label: 'mug row', sub: 'product 1', x: 18.5, y: 1, w: 4.5, kind: 'db' };
const pen: FlowNode = { id: 'pen', label: 'pen row', sub: 'product 3', x: 18.5, y: 6.5, w: 4.5, kind: 'db' };

export const crossedLocks: Scenario = {
  id: 'crossed-locks',
  title: 'Two checkouts stuck on each other',
  situation:
    'Checkout is one transaction that lowers the stock of each product, one at a time, as they sit in the basket. Ana’s basket holds a mug then a pen, Ben’s a pen then a mug, and each has changed its first product and is waiting for the other’s. After 1 second Postgres stops one of them with a “deadlock detected” error.',
  question: 'How do you stop checkouts from getting into this trap?',
  problem: {
    label: 'Each checkout holds one product row and waits for the other, until the database stops one of them',
    w: 24,
    h: 10,
    nodes: [ana, ben, api, mug, pen],
    hops: [
      { from: 'ana', to: 'api', label: 'mug, pen', note: 'Ana pays for her basket.' },
      { from: 'ben', to: 'api', label: 'pen, mug', note: 'Ben pays at the same moment.' },
      { from: 'api', to: ['mug', 'pen'], label: 'first item', kind: 'data', note: 'Ana’s checkout locks the mug row, and Ben’s locks the pen row.', tag: { mug: 'held by Ana', pen: 'held by Ben' } },
      { from: 'api', to: ['pen', 'mug'], label: 'second item', kind: 'data', note: 'Ana now waits for the pen and Ben for the mug. Neither can let go before it finishes.', set: { mug: 'hot', pen: 'hot' }, tag: { mug: 'Ben waits', pen: 'Ana waits' } },
      { from: 'mug', to: 'api', label: 'deadlock', kind: 'error', note: 'Postgres sees the circle and cancels one checkout. That shopper gets an error.' },
    ],
  },
  options: [
    {
      id: 'longer-wait',
      text: 'Let the database wait longer before it steps in',
      correct: false,
      why: 'A longer `deadlock_timeout` can save some checking work when most lock waits end by themselves. These two never will, because each waits for the other. One checkout still fails, only later, and both shoppers wait longer.',
      flow: {
        label: 'With a longer wait the same two checkouts stay stuck longer and one still fails',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...mug, tone: 'hot' }, pen],
        hops: [
          { at: 'api', note: 'The database now waits 10 seconds before it looks for a circle.', tag: { api: 'waits 10 s' } },
          { from: 'api', to: ['mug', 'pen'], label: 'first item', kind: 'data', note: 'Each checkout takes its first row, as before.' },
          { from: 'api', to: ['pen', 'mug'], label: 'second item', kind: 'data', note: 'Each asks for the row the other holds.', tag: { mug: 'Ben waits', pen: 'Ana waits' } },
          { from: 'mug', to: 'api', label: 'error, 10 s', kind: 'error', note: 'Ten seconds later one checkout is cancelled after all.' },
        ],
      },
    },
    {
      id: 'id-order',
      text: 'Always change a basket’s products in id order',
      correct: true,
      why: 'Sort the basket lines by product id before the updates, so every checkout takes the mug (1) before the pen (3). Ben then waits for the mug while holding nothing that Ana needs, and continues when she commits. No circle can form between checkouts that follow this rule.',
      flow: {
        label: 'Both checkouts take the mug first, so Ben simply waits for Ana and then finishes',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...mug, tone: 'hot' }, pen],
        hops: [
          { from: 'ana', to: 'api', label: 'mug, pen', note: 'Ana pays. Her lines are sorted: mug, then pen.' },
          { from: 'ben', to: 'api', label: 'pen, mug', note: 'Ben pays too. The API sorts his lines the same way.' },
          { from: 'api', to: 'mug', label: 'Ana: mug', kind: 'data', note: 'Ana’s checkout locks the mug row.', tag: { mug: 'held by Ana' } },
          { from: 'api', to: 'mug', label: 'Ben: mug', kind: 'data', note: 'Ben’s asks for the same row first, and waits. It holds no product yet.', tag: { mug: 'Ben waits' } },
          { from: 'api', to: 'pen', label: 'Ana: pen', kind: 'data', note: 'The pen is free, so Ana takes it and commits, which releases both rows.', tag: { pen: 'Ana done' } },
          { from: 'api', to: ['mug', 'pen'], label: 'Ben goes on', kind: 'data', note: 'Ben now gets the mug and then the pen.', set: { mug: 'good' }, tag: { mug: 'both sold', pen: 'both sold' } },
        ],
      },
    },
    {
      id: 'more-connections',
      text: 'Allow the API many more database connections',
      correct: false,
      why: 'More connections help when requests queue for one and Postgres has room to spare. These two checkouts already have their connections and are waiting for rows. A new connection cannot free a row that another transaction holds.',
      flow: {
        label: 'Extra connections stay idle while the two checkouts keep waiting for each other',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...mug, tone: 'hot' }, pen],
        hops: [
          { at: 'api', note: 'The API may now open many more connections.', tag: { api: 'bigger pool' } },
          { from: 'api', to: ['mug', 'pen'], label: 'first item', kind: 'data', note: 'Each checkout takes its first row on its own connection.' },
          { from: 'api', to: ['pen', 'mug'], label: 'second item', kind: 'data', note: 'The rows are still held, however many connections are free.', tag: { mug: 'Ben waits', pen: 'Ana waits' } },
          { from: 'mug', to: 'api', label: 'deadlock', kind: 'error', note: 'One checkout is cancelled, the same as before.' },
        ],
      },
    },
  ],
  explainSimply:
    'Two cooks need the salt and the pepper. One grabs salt first, the other pepper first, and each waits for the other. Agree that everyone picks up the salt first, and one simply waits a moment.',
  costs:
    'Every piece of code that changes several products must follow the same rule, or the trap returns. Keep a retry of the whole transaction for deadlock errors too, as a safety net.',
  lesson: { track: 'backend', slug: 'transactions' },
  bottleneck: 'mug',
};
