import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const exportCrash: Scenario = {
  id: 'export-crash',
  title: 'The month-end export',
  situation:
    'Pressing “Export all” makes the API run past its 512 MB of memory and restart. The route reads all 900,000 orders into an array and then joins them into one CSV text of about 270 MB, so one export needs about 600 MB. At month end, four people press the button at the same moment.',
  question: 'How do you make the export work, also at month end?',
  problem: {
    label: 'The API holds every row and then the whole file in memory until it runs out',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'staff', to: 'table', label: 'Export all', note: 'A clerk asks for every order as a file.' },
      { from: 'table', to: 'api', label: 'GET /export', note: 'One route builds the whole file.' },
      { from: 'api', to: 'db', label: 'SELECT all', kind: 'data', note: 'The query has no limit.' },
      { from: 'db', to: 'api', label: '900,000 rows', kind: 'response', note: 'Every row is now in the API’s memory.', set: { api: 'hot' } },
      { at: 'api', note: 'Building the text on top of the rows passes the limit, and the process dies.', set: { api: 'down' }, tag: { api: 'out of memory' } },
      { from: 'api', to: 'table', label: 'cut off', kind: 'error', note: 'Everyone else using the API loses their requests too.' },
    ],
  },
  options: [
    {
      id: 'stream-rows',
      text: 'Stream the orders to the browser in batches of 1,000 rows',
      correct: true,
      why: 'A database cursor, for example `pg-cursor`, hands over 1,000 rows at a time. The API writes them with `res.write` and, when that returns `false`, waits for `drain` before reading more. Memory holds about a batch per export, so four exports fit easily.',
      flow: {
        label: 'The API reads a batch from a cursor, writes it out and only then reads the next',
        w: 24,
        h: 8,
        nodes: [staff, table, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'table', to: 'api', label: 'GET /export', note: 'The request is the same.' },
          { from: 'api', to: 'db', label: 'next 1,000', kind: 'data', note: 'The cursor reads only as far as asked.' },
          { from: 'db', to: 'api', label: '1,000 rows', kind: 'response', note: 'About 0.3 MB of order data, not 270 MB.' },
          { from: 'api', to: 'table', label: 'CSV lines', kind: 'response', note: 'The lines leave at once. A slow download makes the API wait, so nothing piles up.' },
          { at: 'api', note: 'Batch after batch, memory stays flat until the file is complete.', set: { api: 'good' }, tag: { api: 'memory flat' } },
        ],
      },
    },
    {
      id: 'double-memory',
      text: 'Give the API process twice the memory, so 1 GB in all',
      correct: false,
      why: 'More memory can buy time when the peak is fixed and only just too big. It would let one export of 600 MB through, but two at once need 1.2 GB, and the number of orders keeps growing.',
      flow: {
        label: 'With 1 GB one export fits, but two at once still do not',
        w: 24,
        h: 8,
        nodes: [staff, table, { ...api, tone: 'hot', sub: '1 GB' }, db],
        hops: [
          { from: 'table', to: 'api', label: '4 exports', note: 'It is month end again.' },
          { from: 'api', to: 'db', label: 'SELECT all', kind: 'data', note: 'Each export reads every row for itself.' },
          { from: 'db', to: 'api', label: 'all the rows', kind: 'response', note: 'The copies add up.' },
          { at: 'api', note: 'The second export already takes the total past 1 GB.', set: { api: 'down' }, tag: { api: 'out of memory' } },
        ],
      },
    },
    {
      id: 'gzip-file',
      text: 'Compress the CSV text with gzip before sending it to the browser',
      correct: false,
      why: 'Compression makes the download much smaller, which helps on a slow connection. The rows and the full 270 MB text must exist before this step can start, and the compressed copy takes memory on top.',
      flow: {
        label: 'Compressing the finished text does not stop it being built in memory first',
        w: 24,
        h: 8,
        nodes: [staff, table, api, db],
        hops: [
          { from: 'table', to: 'api', label: 'GET /export', note: 'The clerk tries the export.' },
          { from: 'api', to: 'db', label: 'SELECT all', kind: 'data', note: 'All rows are still read at once.' },
          { from: 'db', to: 'api', label: '900,000 rows', kind: 'response', note: 'Memory fills as before.', set: { api: 'hot' } },
          { at: 'api', note: 'The process dies while building the text, before there is anything to compress.', set: { api: 'down' }, tag: { api: 'out of memory' } },
        ],
      },
    },
  ],
  explainSimply:
    'To empty a pond you do not lift all the water at once. You carry it out bucket by bucket, and you only ever hold one bucket.',
  costs:
    'Each export keeps a database connection until the download ends, so limit how many run at once and free the cursor if the person leaves. An error half-way leaves a cut file, because the success status has already been sent. In that case break the connection instead of ending the answer normally, so that the browser can report a failed download.',
  lesson: { track: 'frameworks', slug: 'ex-uploads-streaming' },
  bottleneck: 'api',
};
