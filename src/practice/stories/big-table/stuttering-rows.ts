import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const stutteringRows: Scenario = {
  id: 'stuttering-rows',
  title: 'A second of frozen screen',
  situation:
    'The packing view loads 400 orders quickly, then freezes for 1.2 seconds while a script copies the height of each row to a pinned column beside it. For each row it measures the height, sets it on the pinned cell and moves on, and each new measurement makes the browser work out the page layout again, which takes 3 ms. All 400 rows must stay on the page, because staff print it and search it with the browser.',
  question: 'How do you end the freeze?',
  problem: {
    label: 'Measuring straight after each change makes the browser lay out the page 400 times',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'api', to: 'table', label: '400 rows', kind: 'response', note: 'The data arrives quickly.' },
      { at: 'table', note: 'The script measures row 1 and sets a height. The page layout is now out of date.', tag: { table: '1 of 400' } },
      { at: 'table', note: 'To measure row 2, the browser must lay out the page again, then again for each row.', set: { table: 'hot' }, tag: { table: '400 layouts' } },
      { from: 'staff', to: 'table', label: 'scroll', note: 'The clerk tries to scroll during the loop.' },
      { from: 'table', to: 'staff', label: 'frozen 1.2 s', kind: 'error', note: 'The script holds the browser, so nothing moves until it ends.' },
    ],
  },
  options: [
    {
      id: 'next-frame',
      text: 'Start the same loop from `requestAnimationFrame` instead',
      correct: false,
      why: '`requestAnimationFrame` is good for queuing writes that come from different places, just before a frame. Here each measurement still follows a change inside the loop, so the same 400 layouts happen a moment later.',
      flow: {
        label: 'The same loop inside an animation frame still lays out 400 times',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '400 rows', kind: 'response', note: 'The rows arrive.' },
          { at: 'table', note: 'The script waits for the next frame, then starts the same loop.', tag: { table: 'in the frame' } },
          { at: 'table', note: 'Each measurement still forces a layout, and the frame cannot be drawn until all are done.', tag: { table: '400 layouts' } },
          { from: 'table', to: 'staff', label: 'frozen 1.2 s', kind: 'error', note: 'The freeze starts a little later and lasts as long.' },
        ],
      },
    },
    {
      id: 'read-then-write',
      text: 'Measure every row first, and only then set all the heights',
      correct: true,
      why: 'All 400 measurements now read one up-to-date layout, because nothing changes between them. The writes then pile up and the browser lays out once for all of them. A couple of layouts replace 400.',
      flow: {
        label: 'All heights are read together and then written together, so layout runs only a couple of times',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '400 rows', kind: 'response', note: 'The rows arrive as before.' },
          { at: 'table', note: 'The first loop only measures, so at most one layout is needed.', tag: { table: '400 reads' } },
          { at: 'table', note: 'The second loop only writes. The browser waits and lays them out together.', tag: { table: '400 writes' } },
          { from: 'table', to: 'staff', label: 'rows lined up', kind: 'response', note: 'About two layouts of 3 ms each take the place of 1.2 seconds.', set: { table: 'good' }, tag: { table: '2 layouts' } },
        ],
      },
    },
    {
      id: 'two-halves',
      text: 'Do 200 rows, let the browser draw, then do the other 200',
      correct: false,
      why: 'Splitting long work lets the browser respond in between, which helps when the work itself cannot be cut down. Each measurement here still costs 3 ms, so the page freezes twice for 0.6 seconds.',
      flow: {
        label: 'Two batches of 200 rows give two freezes of 0.6 seconds',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '400 rows', kind: 'response', note: 'The rows arrive.' },
          { at: 'table', note: 'The first 200 rows force 200 layouts.', tag: { table: '0.6 s' } },
          { from: 'table', to: 'staff', label: 'half lined up', kind: 'response', note: 'One frame is drawn, with half of the column still wrong.' },
          { at: 'table', note: 'The other 200 rows force 200 more layouts.', tag: { table: '0.6 s again' } },
          { from: 'table', to: 'staff', label: 'frozen again', kind: 'error', note: 'The total work is the same 1.2 seconds.' },
        ],
      },
    },
  ],
  explainSimply:
    'You are copying 400 shelf heights onto a second set of shelves. If you walk back to re-check the room after every shelf you move, it takes all day; note every height first, then move them all.',
  costs:
    'Reading and writing must stay apart, and one measurement slipped in between the writes brings the forced layouts back. The column also needs lining up again when the window size changes.',
  lesson: { track: 'frontend', slug: 'reflow-repaint' },
  bottleneck: 'table',
};
