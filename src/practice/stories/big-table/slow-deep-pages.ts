import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const slowDeepPages: Scenario = {
  id: 'slow-deep-pages',
  title: 'The further in, the slower',
  situation:
    'The staff page lists 900,000 orders, newest first, 50 at a time, and staff move through it only with “Next”. Page 1 opens in 20 ms, but page 4,000 takes 3 seconds, although there is an index on `(created_at, id)`, the sort order. For page 4,000 the query ends in `LIMIT 50 OFFSET 199950`.',
  question: 'What do you change so that page 4,000 opens quickly?',
  problem: {
    label: 'For page 4,000 Postgres walks past 199,950 rows before it returns 50',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'staff', to: 'table', label: 'Next', note: 'A clerk has worked through the list to page 4,000. A deep page like this is opened about once.' },
      { from: 'table', to: 'api', label: 'page=4000', note: 'The page asks for it by its number.' },
      { from: 'api', to: 'db', label: 'OFFSET 199950', kind: 'data', note: 'The API turns the number into a count of rows to skip.' },
      { at: 'db', note: 'Postgres reads 200,000 rows in index order and throws all but 50 away.', set: { db: 'hot' }, tag: { db: '200,000 read' } },
      { from: 'db', to: 'api', label: '50 rows', kind: 'response', note: 'Only these were wanted.' },
      { from: 'api', to: 'table', label: 'after 3 s', kind: 'error', note: 'The clerk waits, and the next page is slower still.' },
    ],
  },
  options: [
    {
      id: 'bigger-pages',
      text: 'Show 200 orders on each page, so staff press “Next” less often',
      correct: false,
      why: 'Bigger pages save clicks when people scan a long list. But the clerk still has to reach the same order, about row 200,000, which is now on page 1,000. Postgres skips just as many rows to get there.',
      flow: {
        label: 'With 200 rows a page, the same depth still means skipping almost 200,000 rows',
        w: 24,
        h: 8,
        nodes: [staff, table, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'staff', to: 'table', label: 'Next', note: 'The clerk now needs only page 1,000 to reach the same orders.' },
          { from: 'table', to: 'api', label: 'page=1000', note: 'Each page holds four times as many rows.' },
          { from: 'api', to: 'db', label: 'OFFSET 199800', kind: 'data', note: 'The count to skip has hardly changed.' },
          { at: 'db', note: 'Postgres still reads 200,000 rows to return the last 200.', tag: { db: '200,000 read' } },
          { from: 'api', to: 'table', label: 'still 3 s', kind: 'error', note: 'The page is longer and no faster.' },
        ],
      },
    },
    {
      id: 'from-last-row',
      text: 'Ask for the 50 orders that come after the last one on screen',
      correct: true,
      why: 'The page sends the `created_at` and `id` of its last row, and the query says `WHERE (created_at, id) < ($1, $2)` with the same sort and `LIMIT 50`. Postgres jumps to that spot in the index and reads 50 rows, so page 4,000 costs about the same as page 1.',
      flow: {
        label: 'The query starts at the last row shown and reads only the next 50',
        w: 24,
        h: 8,
        nodes: [staff, table, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'staff', to: 'table', label: 'Next', note: 'The clerk presses the same button.' },
          { from: 'table', to: 'api', label: 'last row’s key', note: 'The page sends the time and id of the last order it shows.' },
          { from: 'api', to: 'db', label: 'older than that', kind: 'data', note: 'The query filters by those two values and skips nothing.' },
          { at: 'db', note: 'The index leads straight to the spot, and 50 rows are read.', set: { db: 'good' }, tag: { db: '50 read' } },
          { from: 'api', to: 'table', label: '50 rows', kind: 'response', note: 'The page opens about as fast as page 1.' },
        ],
      },
    },
    {
      id: 'cache-pages',
      text: 'Keep each page’s answer in the API’s memory for one minute',
      correct: false,
      why: 'A cache helps when many requests want the same answer. A deep page here is opened about once, by one clerk, so the first and only request still does the full skip.',
      flow: {
        label: 'The cache has nothing for a page nobody has opened, so the skip still happens',
        w: 24,
        h: 8,
        nodes: [staff, table, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'table', to: 'api', label: 'page=4000', note: 'The clerk opens the deep page.' },
          { at: 'api', note: 'Nobody has asked for this page in the last minute, so the cache is empty.', tag: { api: 'cache miss' } },
          { from: 'api', to: 'db', label: 'OFFSET 199950', kind: 'data', note: 'The same query runs.', tag: { db: '200,000 read' } },
          { from: 'api', to: 'table', label: 'after 3 s', kind: 'error', note: 'The answer is now cached, but the clerk has moved on to page 4,001.' },
        ],
      },
    },
  ],
  explainSimply:
    'To carry on reading a thick book, you do not count 4,000 pages from the cover. You put a bookmark in and open it there.',
  costs:
    'Nobody can jump straight to page 3,000 any more. The sort must end in something unique, here the id, and every other sort you offer needs its own matching index. Send the time back exactly as stored, microseconds included, or rows can be skipped or repeated.',
  lesson: { track: 'backend', slug: 'pagination' },
  bottleneck: 'db',
};
