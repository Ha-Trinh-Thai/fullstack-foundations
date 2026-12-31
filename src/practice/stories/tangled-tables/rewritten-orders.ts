import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'orders', x: 19, y: 3.5, kind: 'db' };

export const rewrittenOrders: Scenario = {
  id: 'rewritten-orders',
  title: 'Last year’s order got more expensive',
  situation:
    'Last year a shopper bought 3 mugs at 8.00 each, 24.00 in all. The mug now costs 10.00, and her old order page says 30.00. The order page, returns and sales reports all work out money from the product’s current price.',
  question: 'What should the shop store so that old orders stay true?',
  problem: {
    label: 'The old order is priced from the product table, so it shows the new price of the mug',
    w: 24,
    h: 10,
    nodes: [shopper, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'old order', note: 'She opens the order from last year.' },
      { from: 'api', to: 'db', label: 'lines + products', kind: 'data', note: 'The order line holds the product and a quantity of 3, but no money.' },
      { at: 'db', note: 'The price comes from the product row, which says 10.00 today.', set: { db: 'hot' }, tag: { db: 'today’s price' } },
      { from: 'db', to: 'api', label: '3 x 10.00', kind: 'response', note: 'Returns and reports read the same way.' },
      { from: 'api', to: 'shop', label: '30.00', kind: 'error', note: 'She paid 24.00.' },
    ],
  },
  options: [
    {
      id: 'line-price',
      text: 'Save the price paid on each line of an order',
      correct: true,
      why: 'Add `price_cents` to `order_items`, fill it at checkout, and make the order page, returns and reports read it. The product price is what a mug costs now; the line price is what she paid. These are two different facts, so storing both is not a mistake.',
      flow: {
        label: 'Each order line keeps what was paid, so the old order stays at 24.00',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You add the column and fill old lines from last year’s confirmation emails, here 8.00.', tag: { db: 'line: 8.00' } },
          { from: 'shop', to: 'api', label: 'old order', note: 'She opens the same order.' },
          { from: 'api', to: 'db', label: 'order lines', kind: 'data', note: 'The amount now comes from the line itself.' },
          { from: 'db', to: 'api', label: '3 x 8.00', kind: 'response', note: 'A later price change does not touch it.', set: { db: 'good' }, tag: { db: 'history kept' } },
          { from: 'api', to: 'shop', label: '24.00', kind: 'response', note: 'One returned mug is refunded at 8.00.' },
        ],
      },
    },
    {
      id: 'order-total',
      text: 'Save the total of each order on the order',
      correct: false,
      why: 'A stored total is handy for listing orders and checking them against payments. It does not say what one returned mug cost when an order has several different items. Returns and reports by product would still use today’s price.',
      flow: {
        label: 'The order page shows the stored total, but a return is still worked out at today’s price',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You store one total on each order. Another old order of hers, a mug and a cap, says 20.00.', tag: { db: 'total 20.00' } },
          { from: 'shop', to: 'api', label: 'return 1 mug', note: 'Her order pages are right now, and she sends back the mug from that order.' },
          { from: 'api', to: 'db', label: 'mug price?', kind: 'data', note: 'The total cannot say how much of the 20.00 was the mug, so the return asks the product.' },
          { from: 'db', to: 'api', label: '10.00', kind: 'error', note: 'She paid 8.00 for it and would get 10.00 back.', tag: { db: 'lines unpriced' } },
        ],
      },
    },
    {
      id: 'invoice-copy',
      text: 'Keep a finished copy of each invoice as a file',
      correct: false,
      why: 'A saved invoice is a good record of exactly what the customer was told, and you may want one anyway. But the order page, returns and reports query the database, not files. They would go on using today’s price.',
      flow: {
        label: 'The invoice file is right, but the pages and reports still read the current price',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'At checkout the API now saves a copy of the invoice.', tag: { api: 'files saved' } },
          { from: 'shop', to: 'api', label: 'old order', note: 'She opens the order page, not the file.' },
          { from: 'api', to: 'db', label: 'lines + products', kind: 'data', note: 'The page runs the same query as before.' },
          { from: 'db', to: 'api', label: '3 x 10.00', kind: 'response', note: 'The order page and the invoice now disagree.', tag: { db: 'today’s price' } },
        ],
      },
    },
  ],
  explainSimply:
    'A shop receipt has the price printed on it. When the shelf label changes next week, your receipt does not change, because it records what you paid, not what the thing costs now.',
  costs:
    'Existing lines must be filled once, from records such as confirmation emails; where the old price was never recorded, it cannot be recovered. Checkout and every page that shows money from past orders must use the new column.',
  lesson: { track: 'backend', slug: 'schema-design' },
  bottleneck: 'db',
};
