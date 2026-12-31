import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const file: FlowNode = { id: 'file', label: 'price file', sub: '200,000 prices', x: 0.3, y: 3, w: 4.2, h: 2, kind: 'external' };
const job: FlowNode = { id: 'job', label: 'night job', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'worker' };
const products: FlowNode = { id: 'products', label: 'products', sub: '500,000, a list', x: 19, y: 3, w: 4.4, h: 2, kind: 'plain' };

export const priceMatch: Scenario = {
  id: 'price-match',
  title: 'The price update that misses its slot',
  situation:
    'A night job matches 200,000 supplier prices to 500,000 shop products, and the matching takes about 17 minutes when the whole job may take 5. For each price it runs `filter` over the full product list to find the one product with that item number, and the matching products are spread all over the list. The job has its own process, so no page waits for it, and loading and saving the data take under a minute.',
  question: 'What do you change so that the job fits into 5 minutes?',
  problem: {
    label: 'For every supplier price the night job compares item numbers with all 500,000 products',
    w: 24,
    h: 10.5,
    nodes: [file, job, products],
    hops: [
      { from: 'file', to: 'job', label: '200,000 prices', kind: 'data', note: 'The job loads the new prices.' },
      { from: 'job', to: 'products', label: 'check all 500,000', note: 'For one price it compares the item number with every product.' },
      { from: 'products', to: 'job', label: '1 match', kind: 'response', note: 'Then it starts again from the top for the next price.' },
      { at: 'job', note: 'That is 100 billion comparisons. At 100 million a second, about 17 minutes.', set: { job: 'hot' }, tag: { job: '17 min' } },
    ],
  },
  options: [
    {
      id: 'map-first',
      text: 'Put the products in a map by item number',
      correct: true,
      why: 'A map goes from an item number to its product in one step on average, however many products there are. Building it takes 500,000 steps and the lookups take 200,000, so about 700,000 in place of 100 billion. The matching now takes well under a second.',
      flow: {
        label: 'The job builds a map of the products once and then looks each price up in it',
        w: 24,
        h: 10.5,
        nodes: [file, { ...job, tone: 'hot' }, products, { id: 'map', label: 'map', sub: 'number to product', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'products', to: 'job', label: 'read once', kind: 'data', note: 'The job reads the product list a single time.' },
          { from: 'job', to: 'map', label: 'store 500,000', kind: 'data', note: 'It files each product under its item number.' },
          { from: 'file', to: 'job', label: '200,000 prices', kind: 'data', note: 'Now it takes the prices one by one.' },
          { from: 'job', to: 'map', label: 'get by number', note: 'Each price needs one lookup, not a walk through the list.' },
          { from: 'map', to: 'job', label: 'the product', kind: 'response', note: 'About 700,000 steps in all, so the job fits its slot easily.', set: { job: 'good' }, tag: { job: 'under 1 s' } },
        ],
      },
    },
    {
      id: 'first-match',
      text: 'Stop searching at the first match',
      correct: false,
      why: 'Using `find` in place of `filter` is a sensible tidy-up, since one match is all there is. With matches spread all over the list, it stops half way on average. That leaves about 50 billion comparisons, or some 8 minutes.',
      flow: {
        label: 'Each search stops at its match, but still walks half the product list on average',
        w: 24,
        h: 10.5,
        nodes: [file, { ...job, tone: 'hot' }, products],
        hops: [
          { from: 'file', to: 'job', label: '200,000 prices', kind: 'data', note: 'The prices are the same as before.' },
          { from: 'job', to: 'products', label: 'check until found', note: 'The search now stops at the right product.' },
          { from: 'products', to: 'job', label: 'about half way', kind: 'response', note: 'On average that is 250,000 products for each price.' },
          { at: 'job', note: 'Half the work is gone, and 8 minutes is still over the limit.', tag: { job: 'about 8 min' } },
        ],
      },
    },
    {
      id: 'worker-thread',
      text: 'Move the matching into a separate worker thread',
      correct: false,
      why: 'A worker thread helps when a long calculation stops a server from answering others. Here nobody is waiting on this process. One thread has the same 100 billion comparisons to make, so it takes just as long.',
      flow: {
        label: 'A worker thread does the same comparisons and takes just as long',
        w: 24,
        h: 10.5,
        nodes: [file, { ...job, tone: 'hot' }, products, { id: 'thread', label: 'worker thread', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'worker' }],
        hops: [
          { from: 'job', to: 'thread', label: 'match these', note: 'The job hands the matching to another thread.' },
          { from: 'thread', to: 'products', label: 'check all 500,000', note: 'That thread searches in exactly the same way.' },
          { at: 'thread', note: 'The work has moved, not shrunk.', tag: { thread: '17 min' } },
          { from: 'thread', to: 'job', label: 'done, late', kind: 'error', note: 'The job waits for the thread and misses its slot.', tag: { job: 'still 17 min' } },
        ],
      },
    },
  ],
  explainSimply:
    'Finding each person by knocking on every door in town takes forever. Make an address book once, and after that you look up the name and go straight there.',
  costs:
    'The map takes extra memory and has to be built again when the products change. If two products ever shared an item number, the map would silently keep only the last one, so check that the numbers are unique.',
  lesson: { track: 'generic-cs', slug: 'hash-tables' },
  bottleneck: 'job',
};
