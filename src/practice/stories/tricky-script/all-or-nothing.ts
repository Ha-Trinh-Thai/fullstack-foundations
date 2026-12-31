import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'script', sub: 'dashboard', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const reviews: FlowNode = { id: 'reviews', label: 'reviews', x: 10, y: 0.6, w: 5, h: 2, kind: 'server' };
const sales: FlowNode = { id: 'sales', label: 'sales', x: 10, y: 4, w: 5, h: 2, kind: 'server' };
const stock: FlowNode = { id: 'stock', label: 'stock', x: 10, y: 7.4, w: 5, h: 2, kind: 'server' };
const page: FlowNode = { id: 'page', label: 'page', sub: 'three panels', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const allOrNothing: Scenario = {
  id: 'all-or-nothing',
  title: 'Three panels, all blank',
  situation:
    'The dashboard runs `await Promise.all([loadReviews(), loadSales(), loadStock()])` and then draws three separate panels, and today all of them are empty. The reviews service will be down for about an hour, so `loadReviews` rejects, while sales and stock answer in 200 ms.',
  question: 'How do you get the working panels back on the screen?',
  problem: {
    label: 'One failed request rejects the whole group, so no panel is drawn',
    w: 24,
    h: 10,
    nodes: [script, reviews, sales, stock, page],
    hops: [
      { from: 'script', to: ['reviews', 'sales', 'stock'], label: 'load', note: 'All three requests start together.' },
      { from: 'reviews', to: 'script', label: 'error', kind: 'error', note: '`Promise.all` rejects as soon as one request fails.', set: { reviews: 'down' }, tag: { reviews: 'down' } },
      { from: 'sales', to: 'script', label: 'figures', kind: 'response', note: 'This answer arrives, but the group has already failed. Stock’s answer is ignored too.' },
      { at: 'page', note: 'The line after `await` never runs, so nothing is drawn.', set: { page: 'hot' }, tag: { page: 'all empty' } },
    ],
  },
  options: [
    {
      id: 'retry',
      text: 'Try all three again, up to three times',
      correct: false,
      why: 'Retrying helps with a brief fault, such as one dropped connection. Reviews will be down for an hour, so every attempt fails in the same way. Sales and stock are asked again and again for answers that are thrown away.',
      flow: {
        label: 'Every retry fails on reviews again, so the page stays empty',
        w: 24,
        h: 10,
        nodes: [script, reviews, sales, stock, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: ['reviews', 'sales', 'stock'], label: 'try again', note: 'The whole group is requested once more.' },
          { from: 'reviews', to: 'script', label: 'error', kind: 'error', note: 'The service has not come back.', set: { reviews: 'down' }, tag: { reviews: 'down' } },
          { from: 'script', to: ['reviews', 'sales', 'stock'], label: 'last try', note: 'The healthy services do the same work each time.' },
          { from: 'reviews', to: 'script', label: 'error', kind: 'error', note: 'After the last try there is still nothing to draw.', tag: { page: 'all empty' } },
        ],
      },
    },
    {
      id: 'in-turn',
      text: 'Load them in the same order in one `try`',
      correct: false,
      why: 'Loading in turn is right when one request needs the answer of the one before. Here reviews still goes first, and its error jumps straight to the `catch`. Sales and stock are not even requested.',
      flow: {
        label: 'The first error leaves the try block, so the other two are never requested',
        w: 24,
        h: 10,
        nodes: [script, reviews, sales, stock, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'reviews', label: 'load', note: 'Only reviews is asked, and the script waits.' },
          { from: 'reviews', to: 'script', label: 'error', kind: 'error', note: 'The `await` throws, and the rest of the `try` block is skipped.', set: { reviews: 'down' }, tag: { reviews: 'down' } },
          { at: ['sales', 'stock'], note: 'Both services are healthy, and nobody calls them.', tag: { sales: 'not asked', stock: 'not asked' } },
          { at: 'page', note: 'There is nothing to put in any panel.', tag: { page: 'all empty' } },
        ],
      },
    },
    {
      id: 'settled',
      text: 'Gather the results with `Promise.allSettled`',
      correct: true,
      why: '`allSettled` waits for every request and does not reject. It reports each one as fulfilled or rejected, so draw the panels that have a value and write “unavailable” in the other. It still waits for the slowest, so give each request a time limit in case one hangs.',
      flow: {
        label: 'Each result is reported separately, so two panels fill and one says unavailable',
        w: 24,
        h: 10,
        nodes: [script, reviews, sales, stock, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: ['reviews', 'sales', 'stock'], label: 'load', note: 'All three still start together.' },
          { from: 'reviews', to: 'script', label: 'error', kind: 'error', note: 'This result is recorded as rejected, and the waiting goes on.', set: { reviews: 'down' }, tag: { reviews: 'down' } },
          { from: 'sales', to: 'script', label: 'figures', kind: 'response', note: 'Sales and stock are recorded as fulfilled.' },
          { at: 'page', note: 'The script draws sales and stock. The reviews panel shows a short message of its own.', set: { page: 'good' }, tag: { page: '2 of 3 shown' } },
        ],
      },
    },
  ],
  explainSimply:
    'Three friends are fetching lunch. You refuse to eat anything because one shop is shut. Better to wait for all three to come back, eat what they brought and note what is missing.',
  costs:
    'You must now check the status of every result and design a message for each missing panel. A failure no longer shows up as a thrown error, so record the reason yourself or nobody will notice.',
  lesson: { track: 'frontend', slug: 'promises-async' },
  bottleneck: 'page',
};
