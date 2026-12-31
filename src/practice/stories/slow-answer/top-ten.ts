import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const file: FlowNode = { id: 'file', label: 'export file', sub: '30M orders', x: 0.3, y: 3, w: 4.2, h: 2, kind: 'external' };
const job: FlowNode = { id: 'job', label: 'report job', sub: 'may use 1 GB', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'worker' };
const result: FlowNode = { id: 'result', label: 'result', sub: '10 orders', x: 19, y: 3, w: 4.2, h: 2, kind: 'plain' };

export const topTen: Scenario = {
  id: 'top-ten',
  title: 'The leaderboard that runs out of memory',
  situation:
    'A job must show the 10 biggest orders from an export file of 30,000,000 orders. It first loads every order, about 80 bytes each, into one list and then sorts it. The job may use 1 GB of memory, and it stops with an out of memory error.',
  question: 'How should the job find those 10 orders?',
  problem: {
    label: 'The job loads all 30 million orders into memory and runs out before it can finish',
    w: 24,
    h: 10.5,
    nodes: [file, job, result],
    hops: [
      { from: 'file', to: 'job', label: 'all orders', kind: 'data', note: 'The job reads the whole file into a list.' },
      { at: 'job', note: 'The list needs about 2.4 GB, far more than the job may use.', set: { job: 'hot' }, tag: { job: '2.4 GB' } },
      { at: 'job', note: 'The process stops before the list is even complete.', set: { job: 'down' }, tag: { job: 'out of memory' } },
      { from: 'job', to: 'result', label: 'nothing', kind: 'error', note: 'No orders reach the report.' },
    ],
  },
  options: [
    {
      id: 'faster-sort',
      text: 'Switch from this sort to a quicker method',
      correct: false,
      why: 'A better sorting method helps when the sort itself is what takes too long. Here the memory runs out while the list is being loaded. A quicker sort in memory still needs the whole list there first.',
      flow: {
        label: 'A quicker sort never gets to start because loading the list already fails',
        w: 24,
        h: 10.5,
        nodes: [file, job, result],
        hops: [
          { at: 'job', note: 'You swap in a quicker way of sorting.', tag: { job: 'new sort' } },
          { from: 'file', to: 'job', label: 'all orders', kind: 'data', note: 'The same 2.4 GB has to be loaded first.', set: { job: 'hot' } },
          { at: 'job', note: 'Memory runs out before sorting begins.', set: { job: 'down' }, tag: { job: 'out of memory' } },
        ],
      },
    },
    {
      id: 'two-halves',
      text: 'Sort two halves of the orders side by side',
      correct: false,
      why: 'Two sorts at once can save time when there are spare CPU cores and enough memory. Both halves are in memory together, so it is still 2.4 GB. Even one half, 1.2 GB, is over the limit.',
      flow: {
        label: 'Sorting two halves at once still holds both of them in memory',
        w: 24,
        h: 10.5,
        nodes: [file, job, result],
        hops: [
          { from: 'file', to: 'job', label: 'first half', kind: 'data', note: 'One half alone is about 1.2 GB.', set: { job: 'hot' }, tag: { job: '1.2 GB' } },
          { from: 'file', to: 'job', label: 'second half', kind: 'data', note: 'The other half is loaded beside it.', tag: { job: '2.4 GB' } },
          { at: 'job', note: 'The limit of 1 GB is passed, and the process stops.', set: { job: 'down' }, tag: { job: 'out of memory' } },
        ],
      },
    },
    {
      id: 'keep-ten',
      text: 'Hold just the ten best while reading the file',
      correct: true,
      why: 'Read the file one line at a time and keep a small min-heap of 10 orders, with the smallest on top. The first 10 go straight in; after that, an order that beats the smallest replaces it, and any other is dropped. Memory holds 10 orders and a little reading buffer, however long the file grows.',
      flow: {
        label: 'The job reads line by line and keeps only the ten largest orders in a small heap',
        w: 24,
        h: 10.5,
        nodes: [file, { ...job, tone: 'down' }, result, { id: 'heap', label: 'small heap', sub: '10 slots', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'file', to: 'job', label: 'one line', kind: 'data', note: 'The job reads a single order at a time.', set: { job: 'normal' } },
          { from: 'job', to: 'heap', label: 'beats smallest?', note: 'It compares the order with the smallest of the 10 kept so far.' },
          { at: 'heap', note: 'A bigger order takes that place; a smaller one is thrown away.', tag: { heap: 'still 10' } },
          { at: 'job', note: 'All 30 million pass through, and memory never grows with them.', set: { job: 'good' }, tag: { job: 'memory flat' } },
          { from: 'heap', to: 'result', label: '10 orders', kind: 'response', note: 'At the end the heap holds the answer. Sort these 10 for display.' },
        ],
      },
    },
  ],
  explainSimply:
    'A judge picking the ten best cakes does not need a table for every cake in the country. They keep ten on the table, and a better cake pushes the weakest one off.',
  costs:
    'The job still reads all 30 million lines, so it is not instant. Sorting the file in pieces on disk would also fit in memory, but is far more work for 10 orders. Everything outside the 10 is thrown away, so a different question, such as the next 10, means reading the file again. Decide which order wins when two have the same total.',
  lesson: { track: 'generic-cs', slug: 'top-k' },
  bottleneck: 'job',
};
