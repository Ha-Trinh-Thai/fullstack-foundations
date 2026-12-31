import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ana: FlowNode = { id: 'ana', label: 'Ana', x: 0.3, y: 1, w: 3, kind: 'client' };
const ben: FlowNode = { id: 'ben', label: 'Ben', x: 0.3, y: 6.5, w: 3, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'Mug stock: 1', x: 19, y: 3.5, kind: 'db' };

export const lastItemTwice: Scenario = {
  id: 'last-item-twice',
  title: 'The last Mug sold twice',
  situation:
    'There was one Mug left, and now two people have paid for it. Checkout runs in a transaction at the Postgres default settings: it reads the stock, checks it in JavaScript, then writes the new number. The logs show Ana and Ben both read 1, a few milliseconds apart.',
  question: 'How do you stop the shop selling a Mug it does not have?',
  problem: {
    label: 'Two checkouts both read a stock of 1 and both write 0, so one Mug is sold twice',
    w: 24,
    h: 10,
    nodes: [ana, ben, api, db],
    hops: [
      { from: 'ana', to: 'api', label: 'buy Mug', note: 'Ana presses Buy.' },
      { from: 'ben', to: 'api', label: 'buy Mug', note: 'Ben presses Buy at the same moment.' },
      { from: 'api', to: 'db', label: 'read stock, twice', kind: 'data', note: 'Each checkout asks how many Mugs are left.' },
      { from: 'db', to: 'api', label: '1 and 1', kind: 'response', note: 'Both are told 1, because neither has written yet.' },
      { from: 'api', to: 'db', label: 'write 0, twice', kind: 'data', note: 'Both decide there is enough and write 0. Postgres sees nothing wrong.', set: { db: 'hot' }, tag: { db: 'oversold' } },
    ],
  },
  options: [
    {
      id: 'conditional-update',
      text: 'Lower the stock in one `UPDATE` that only runs if enough is left',
      correct: true,
      why: '`UPDATE products SET stock = stock - 1 WHERE id = 1 AND stock >= 1` checks and changes in one step. Ben’s update waits for Ana to commit, checks the new value and changes no rows, so the API rolls back his order and says sold out. Ben may still have seen "1 left" on his page a moment earlier.',
      flow: {
        label: 'The database checks and lowers the stock in one statement, so only Ana gets the Mug',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'buy Mug', note: 'Ana presses Buy.' },
          { from: 'api', to: 'db', label: 'UPDATE if stock >= 1', kind: 'data', note: 'One row changes, and it stays locked until Ana’s transaction ends.', tag: { db: 'Ana: 1 row' } },
          { from: 'ben', to: 'api', label: 'buy Mug', note: 'Ben presses Buy at the same moment.' },
          { from: 'api', to: 'db', label: 'UPDATE if stock >= 1', kind: 'data', note: 'His update waits for Ana to commit, then checks the stock again. It is now 0.', tag: { db: 'Ben: 0 rows' } },
          { from: 'db', to: 'api', label: '0 rows changed', kind: 'response', note: 'No row changed, so the API rolls back Ben’s order.', set: { db: 'good' }, tag: { db: 'sold once' } },
          { from: 'api', to: 'ben', label: '409 sold out', kind: 'error', note: 'Ben is told it is sold out, and gets no order.' },
        ],
      },
    },
    {
      id: 'check-again',
      text: 'Check the stock a second time just before saving',
      correct: false,
      why: 'A late check can catch stock that sold out while a shopper was filling in the form. But reading and writing are still two steps. Ben can read between Ana’s check and her commit, so the gap is smaller and still there.',
      flow: {
        label: 'Both checkouts pass the second check before either has saved, so the Mug is still sold twice',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'buy Mug', note: 'Ana presses Buy.' },
          { from: 'ben', to: 'api', label: 'buy Mug', note: 'Ben presses Buy at the same moment.' },
          { from: 'api', to: 'db', label: 'check again, twice', kind: 'data', note: 'Just before saving, each checkout reads the stock once more.' },
          { from: 'db', to: 'api', label: 'still 1 and 1', kind: 'response', note: 'Neither has committed, so both still see 1.' },
          { from: 'api', to: 'db', label: 'write 0, twice', kind: 'data', note: 'The gap between check and write is short, but both fit inside it.', tag: { db: 'oversold' } },
        ],
      },
    },
    {
      id: 'hide-low',
      text: 'Show an item as sold out once fewer than 3 are left',
      correct: false,
      why: 'A safety margin can help when your stock count differs from the shelf. It only changes what the page shows. Anyone whose page loaded earlier can still press Buy, and checkout runs the same read and write. You also stop selling your last items to new visitors.',
      flow: {
        label: 'New visitors see sold out, but Ana and Ben already have the page open and both buy the Mug',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'New page views now say sold out when stock is under 3.', tag: { api: 'hides low' } },
          { from: 'ana', to: 'api', label: 'buy Mug', note: 'Ana loaded the page when 5 were left, so her Buy button is still there.' },
          { from: 'ben', to: 'api', label: 'buy Mug', note: 'So is Ben’s.' },
          { from: 'api', to: 'db', label: 'read stock, twice', kind: 'data', note: 'Both checkouts read 1, as before.' },
          { from: 'api', to: 'db', label: 'write 0, twice', kind: 'data', note: 'Both write 0.', tag: { db: 'oversold' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two people look into a cookie jar, both see one cookie and both are promised it. Instead, you only get a cookie by taking it out. The second hand finds the jar empty.',
  costs:
    'The code must handle "no rows changed" and undo the rest of the order. Buyers of the same item now wait in a short line on that row, so the transaction must stay quick, and orders with several items should lock them in a fixed order.',
  lesson: { track: 'backend', slug: 'transactions' },
  bottleneck: 'db',
};
