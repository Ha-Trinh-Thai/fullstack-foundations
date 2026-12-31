import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const halfSorted: Scenario = {
  id: 'half-sorted',
  title: 'The biggest order is missing',
  situation:
    'A manager clicks “Largest total first” and sees €310 at the top, but she knows there is an order for €4,900. The page now loads more orders as staff scroll, but so far it holds only the 50 newest of the 900,000, and the click rearranges those rows in the browser. An order is about 300 bytes.',
  question: 'How do you get the true largest orders on screen?',
  problem: {
    label: 'The page sorts the 50 newest orders, while the largest one was never sent to it',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'api', to: 'table', label: '50 newest', kind: 'response', note: 'The page opens with the newest orders.' },
      { from: 'staff', to: 'table', label: 'Largest first', note: 'The manager asks for the biggest totals.' },
      { at: 'table', note: 'The script sorts the rows it has, all 50 of them.', tag: { table: '50 rows' } },
      { from: 'table', to: 'staff', label: '€310 on top', kind: 'error', note: '€310 is only the largest of the newest 50.', set: { table: 'hot' } },
      { at: 'db', note: 'The €4,900 order is older, so it was never sent to the page.', tag: { db: 'has €4,900' } },
    ],
  },
  options: [
    {
      id: 'load-everything',
      text: 'Load all 900,000 orders into the page and then sort them there',
      correct: false,
      why: 'Sorting in the browser is quick and correct when the whole list is small, say a few hundred rows. Here it is about 270 MB to download and hold, plus 900,000 rows to draw, and the tab is likely to freeze or crash.',
      flow: {
        label: 'Sending every order to the page overwhelms the browser tab',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'table', to: 'api', label: 'all orders', note: 'The page asks for the whole list before sorting.' },
          { from: 'api', to: 'db', label: 'no LIMIT', kind: 'data', note: 'Every row is read.' },
          { from: 'db', to: 'api', label: '900,000 rows', kind: 'response', note: 'At 300 bytes each, that is about 270 MB.' },
          { from: 'api', to: 'table', label: '270 MB', kind: 'error', note: 'Even if the API managed to build an answer this big, the tab would have to download, parse, sort and draw it all.', set: { table: 'down' }, tag: { table: 'not responding' } },
        ],
      },
    },
    {
      id: 'sort-in-query',
      text: 'Let the API’s query sort by the column that she clicked',
      correct: true,
      why: 'Postgres has every order, so `ORDER BY total_cents DESC, id DESC LIMIT 50` returns the true top 50. It sorts first and cuts the page afterwards. A column name cannot be a `$1` parameter, so the API picks it from a fixed list of allowed sorts.',
      flow: {
        label: 'Postgres sorts all orders by total and returns the first 50',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'staff', to: 'table', label: 'Largest first', note: 'The manager clicks the same heading.' },
          { from: 'table', to: 'api', label: 'sort=total', note: 'The page asks for a fresh first page in that order.' },
          { from: 'api', to: 'db', label: 'ORDER BY total', kind: 'data', note: 'The API accepts only sort names on its list, then sorts before the limit.' },
          { from: 'db', to: 'api', label: 'top 50', kind: 'response', note: 'These are the largest of all 900,000.' },
          { from: 'api', to: 'table', label: '€4,900 first', kind: 'response', note: 'The page draws the rows in the order they arrive.', set: { table: 'good' } },
        ],
      },
    },
    {
      id: 'sort-on-load',
      text: 'Sort again in the page every time that more rows have loaded',
      correct: false,
      why: 'This keeps the loaded rows in order, which is enough once every row is loaded. Until then the top row is only the largest so far, and it can change under the manager’s eyes with each load.',
      flow: {
        label: 'Sorting again after each load still covers only the rows loaded so far',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'table', to: 'api', label: 'next 50', note: 'The manager scrolls and more rows load.' },
          { from: 'api', to: 'table', label: '50 more', kind: 'response', note: 'They are simply the next newest orders.' },
          { at: 'table', note: 'The script sorts again, now over 100 rows.', tag: { table: '100 rows' } },
          { from: 'table', to: 'staff', label: 'still not €4,900', kind: 'error', note: 'The big order may be hundreds of thousands of rows further down.' },
        ],
      },
    },
  ],
  explainSimply:
    'To find the tallest child in a school, lining up one class is not enough. You have to ask the office, which has everyone’s height.',
  costs:
    'Each sort the page offers must be on the API’s list, and without an index such as `(total_cents, id)` Postgres reads all 900,000 rows on every click. Changing the sort starts again from the top. To load more, the query must then continue after the last row’s total and id, not its time and id.',
  lesson: { track: 'frameworks', slug: 'next-search-pagination' },
  bottleneck: 'table',
};
