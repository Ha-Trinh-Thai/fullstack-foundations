import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const wrongTicks: Scenario = {
  id: 'wrong-ticks',
  title: 'The wrong orders are cancelled',
  situation:
    'A clerk ticks the 2nd and 5th orders, clicks the “Total” heading to sort, then presses “Cancel ticked”, and two other orders are cancelled. The page stores her ticks as the row numbers 2 and 5. The shop takes new orders all day, and each fresh list includes them.',
  question: 'How do you make sure that only the orders she chose are cancelled?',
  problem: {
    label: 'The ticks stay on rows 2 and 5 while different orders move into those rows',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'staff', to: 'table', label: 'tick 2 and 5', note: 'She picks orders 871 and 902. The page notes only rows 2 and 5.', tag: { table: 'rows 2, 5' } },
      { from: 'staff', to: 'table', label: 'sort by total', note: 'The API sends the rows back in a new order.' },
      { at: 'table', note: 'Rows 2 and 5 still look ticked, but they now hold orders 455 and 610.', set: { table: 'hot' }, tag: { table: 'ticks: 455, 610' } },
      { from: 'staff', to: 'table', label: 'Cancel ticked', note: 'She does not look again before pressing.' },
      { from: 'table', to: 'api', label: '455 and 610', kind: 'error', note: 'The page reads the orders that sit in rows 2 and 5 now.' },
      { from: 'api', to: 'db', label: 'cancel', kind: 'error', note: 'Two customers who wanted their orders lose them.' },
    ],
  },
  options: [
    {
      id: 'clear-sort',
      text: 'Put the list back to newest first just before cancelling',
      correct: false,
      why: 'This would work if the first list came back exactly as it was. Orders that arrived in the meantime sit at the top and push every row down, so rows 2 and 5 hold other orders again.',
      flow: {
        label: 'The newest first list has gained new orders, so the row numbers point elsewhere',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'staff', to: 'table', label: 'Cancel ticked', note: 'The page first asks for the newest orders again.' },
          { from: 'table', to: 'api', label: 'newest first', note: 'It expects the old list.' },
          { from: 'api', to: 'table', label: '2 new on top', kind: 'response', note: 'Two orders have arrived, so everything moved down two rows.', tag: { table: 'shifted' } },
          { from: 'table', to: 'api', label: 'wrong two', kind: 'error', note: 'Rows 2 and 5 are not orders 871 and 902.' },
        ],
      },
    },
    {
      id: 'are-you-sure',
      text: 'Ask “Cancel 2 orders?” and go on only if she says yes',
      correct: false,
      why: 'A question like this stops a slip of the mouse, which is worth having for a cancel. Here she did mean to cancel 2 orders, so the count looks right and she says yes to the wrong two.',
      flow: {
        label: 'The count in the question matches, so the wrong orders are confirmed',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'table', to: 'staff', label: 'cancel 2?', note: 'The question shows how many, which is what she expects.' },
          { from: 'staff', to: 'table', label: 'yes', note: 'Nothing tells her that the two have changed.' },
          { from: 'table', to: 'api', label: '455 and 610', kind: 'error', note: 'The same wrong orders are sent.', tag: { table: 'still wrong' } },
          { from: 'api', to: 'db', label: 'cancel', kind: 'error', note: 'They are cancelled, with her approval.' },
        ],
      },
    },
    {
      id: 'by-order-id',
      text: 'Store each tick as an order id, not as a place in the list',
      correct: true,
      why: 'A tick kept as `871` stays with order 871 wherever its row moves, and the box is drawn from `ticked.has(order.id)`. Give each row the order id as its `key` too. A position names a place, and another order can move into it.',
      flow: {
        label: 'Ticks are kept by order id, so they move with their orders',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'staff', to: 'table', label: 'tick 2 and 5', note: 'The page notes which orders sit there.', tag: { table: 'ids 871, 902' } },
          { from: 'staff', to: 'table', label: 'sort by total', note: 'The rows come back in a new order.' },
          { at: 'table', note: 'The ticks are drawn beside 871 and 902, wherever they are now.' },
          { from: 'table', to: 'api', label: '871 and 902', note: 'Cancel sends the ids, not the rows.', set: { table: 'good' } },
          { from: 'api', to: 'db', label: 'cancel', kind: 'data', note: 'The two chosen orders are cancelled.' },
        ],
      },
    },
  ],
  explainSimply:
    'If you reserve “the second chair from the door” and someone moves the chairs, you get another chair. If you put your name tag on the chair, it stays yours wherever it goes.',
  costs:
    'A ticked order can now be out of sight after a sort or filter and still be cancelled, so show how many are ticked and which. Clear the ticks after the action. The API must still check that each order may be cancelled.',
  lesson: { track: 'frameworks', slug: 'component-model' },
  bottleneck: 'table',
};
