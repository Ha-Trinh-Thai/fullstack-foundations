import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 8.5, y: 3.5, kind: 'server' };
const main: FlowNode = { id: 'main', label: 'main Postgres', x: 19, y: 1, kind: 'db' };
const copy: FlowNode = { id: 'copy', label: 'read copy', x: 19, y: 7, kind: 'db' };

export const vanishingOrder: Scenario = {
  id: 'vanishing-order',
  title: 'Paid, but where is the order?',
  situation:
    'Overnight you added a read copy of Postgres, and the API now sends every database read to it. The copy is only 30% busy, but when many orders are saved at once it can run up to 4 seconds behind. Shoppers pay, open “My orders”, see nothing new, and a few of them pay a second time.',
  question: 'The second day has just begun. What do you do first?',
  problem: {
    label: 'An order is saved in the main database, but the shopper’s next read goes to a copy that does not have it yet',
    w: 24,
    h: 10,
    nodes: [shopper, api, main, copy],
    hops: [
      { from: 'shop', to: 'api', label: 'pay', note: 'A shopper pays for an order.' },
      { from: 'api', to: 'main', label: 'save order', kind: 'data', note: 'All writes go to the main database.', tag: { main: 'has order' } },
      { from: 'shop', to: 'api', label: 'GET /orders', note: 'A second later the shopper opens “My orders”.' },
      { from: 'api', to: 'copy', label: 'read orders', note: 'The read goes to the copy, which is still catching up.', tag: { copy: '4 s behind' } },
      { from: 'api', to: 'shop', label: 'no new order', kind: 'error', note: 'The list does not show the order, so the shopper thinks the payment was lost.', set: { shop: 'hot' } },
    ],
  },
  options: [
    {
      id: 'second-copy',
      text: 'Add a second read copy, so that each copy has far fewer reads to answer',
      correct: false,
      why: 'More copies help when a copy has more reads than it can answer. This one is only 30% busy, and it falls behind during bursts of writes. A second copy has to apply the same writes, so it can be just as late.',
      flow: {
        label: 'A second read copy also lags, so the shopper still sees no new order',
        w: 24,
        h: 12,
        nodes: [shopper, api, main, copy, { ...copy, id: 'copy2', label: 'read copy 2', x: 10, y: 9.5 }],
        hops: [
          { from: 'main', to: 'copy', label: 'changes', kind: 'data', note: 'The first copy receives every write.', tag: { copy: '4 s behind' } },
          { from: 'shop', to: 'api', label: 'GET /orders', note: 'A shopper who has just paid opens the list.' },
          { from: 'api', to: 'copy2', label: 'read orders', note: 'The read may now go to the second copy.', tag: { copy2: 'also behind' } },
          { from: 'api', to: 'shop', label: 'no new order', kind: 'error', note: 'It has not applied that order yet either.', set: { shop: 'hot' } },
        ],
      },
    },
    {
      id: 'ask-refresh',
      text: 'Add a note asking shoppers to refresh if a new order is not listed',
      correct: false,
      why: 'A note is quick to add and may calm a few people. The page still tells a shopper who has just paid that there is no order, and a refresh within a few seconds can show the same thing. Some will pay again anyway.',
      flow: {
        label: 'The shopper reads a note and refreshes, and the lagging copy still has no order',
        w: 24,
        h: 10,
        nodes: [shopper, api, main, copy],
        hops: [
          { from: 'api', to: 'shop', label: 'list + note', kind: 'response', note: 'The list is missing the order, with a note under it: “Refresh if something is missing.”' },
          { from: 'shop', to: 'api', label: 'refresh', note: 'The shopper refreshes right away.' },
          { from: 'api', to: 'copy', label: 'read orders', note: 'The same copy is asked, and it is still behind.', tag: { copy: '4 s behind' } },
          { from: 'api', to: 'shop', label: 'no new order', kind: 'error', note: 'The shopper is now more worried than before.', set: { shop: 'hot' } },
        ],
      },
    },
    {
      id: 'read-main',
      text: 'For 10 seconds after a shopper writes, read their data from the main database',
      correct: true,
      why: 'The main database always has the shopper’s latest write, and 10 seconds is well over the 4 seconds of lag you have seen. Keep the time of the last write in the shared session store, so that both API servers know it. Few shoppers have just written at any moment: at about 5 orders a second and 3 reads each, orders add only some 15 reads a second.',
      flow: {
        label: 'After paying, the shopper’s reads go to the main database for 10 seconds, so the order is there',
        w: 24,
        h: 10,
        nodes: [shopper, api, main, copy],
        hops: [
          { from: 'api', to: 'main', label: 'save order', kind: 'data', note: 'The order is saved, and the session notes that this shopper has just written.', tag: { api: 'wrote just now' } },
          { from: 'shop', to: 'api', label: 'GET /orders', note: 'The shopper opens “My orders” a second later.' },
          { from: 'api', to: 'main', label: 'read orders', note: 'Less than 10 seconds have passed, so this shopper is read from the main database.' },
          { from: 'api', to: 'shop', label: 'order listed', kind: 'response', note: 'The new order is there.', set: { shop: 'good' } },
          { from: 'api', to: 'copy', label: 'other reads', kind: 'data', note: 'Everyone who has not just written still uses the copy.' },
        ],
      },
    },
  ],
  explainSimply:
    'The head office writes each order in its book, and a branch copies the book a moment later. If you have just ordered and ask the branch, it may not have your line yet. So for a little while after you order, you are sent to the head office to ask.',
  costs:
    'The code must now remember who has just written and choose a database for each read. If the copy ever falls more than 10 seconds behind, the problem returns, so watch the lag and alert on it. Other people may still see slightly old data, so checkout must always read price and stock from the main database.',
  lesson: { track: 'system-design', slug: 'replication' },
  bottleneck: 'shop',
};
