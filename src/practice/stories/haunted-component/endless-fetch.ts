import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const comp: FlowNode = { id: 'comp', label: 'component', sub: 'Reviews', x: 0.5, y: 1, w: 5, h: 2, kind: 'plain' };
const effect: FlowNode = { id: 'effect', label: 'effect', sub: 'fetches reviews', x: 0.5, y: 7.5, w: 5, h: 2, kind: 'pattern' };
const state: FlowNode = { id: 'state', label: 'state', sub: 'reviews', x: 18, y: 1, w: 5, h: 2, kind: 'cache' };
const api: FlowNode = { id: 'api', label: 'API', x: 18, y: 7.5, w: 5, h: 2, kind: 'server' };

export const endlessFetch: Scenario = {
  id: 'endless-fetch',
  title: 'The request that never stops',
  situation:
    'The reviews panel calls the API again and again while the shopper does nothing. Its effect lists one dependency: an object called `query`, which holds the product id and is written in the component body, and stores each answer with `setReviews`. An answer takes 0.2 seconds, so 200 open pages send about 1,000 requests a second.',
  question: 'How do you get one request for each product a shopper opens?',
  problem: {
    label: 'Each answer causes a render, each render builds a new object, and the new object starts the next request',
    w: 24,
    h: 10.5,
    nodes: [comp, effect, state, api],
    hops: [
      { from: 'comp', to: 'effect', label: 'deps [query]', note: 'The component renders, builds the `query` object and the effect runs after it.' },
      { from: 'effect', to: 'api', label: 'GET reviews', note: 'The effect asks for the reviews.' },
      { from: 'api', to: 'state', label: 'setReviews', kind: 'response', note: 'The answer is read into a new array, so React sees a change.' },
      { from: 'state', to: 'comp', label: 'render again', kind: 'event', note: 'The component runs again, and so does the line that writes the `query` object.' },
      { from: 'comp', to: 'effect', label: 'deps [query]', note: 'The contents match, but it is another object, so the effect runs again.' },
      { from: 'effect', to: 'api', label: 'GET again', kind: 'error', note: 'The circle has no end.', set: { api: 'hot' }, tag: { api: '1,000 req/s' } },
    ],
  },
  options: [
    {
      id: 'no-list',
      text: 'Remove the effect’s dependency list',
      correct: false,
      why: 'No list is right for the rare effect that must run after every render. That is exactly the problem here: each answer causes a render, and each render now runs the effect, whatever the `query` object holds.',
      flow: {
        label: 'Without a list the effect runs after every render, so each answer still starts another request',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, state, { ...api, tone: 'hot' }],
        hops: [
          { from: 'comp', to: 'effect', label: 'after render', note: 'With no list, React has nothing to compare. It runs the effect every time.' },
          { from: 'effect', to: 'api', label: 'GET reviews', note: 'Another request goes out.' },
          { from: 'api', to: 'state', label: 'setReviews', kind: 'response', note: 'Another new array arrives.' },
          { from: 'state', to: 'comp', label: 'render again', kind: 'event', note: 'A render is all the effect needs to run once more.' },
          { from: 'effect', to: 'api', label: 'GET again', kind: 'error', note: 'The load is the same as before.', tag: { api: '1,000 req/s' } },
        ],
      },
    },
    {
      id: 'delay',
      text: 'Wait one second before each fetch',
      correct: false,
      why: 'A delay helps when a value changes quickly, such as typing in a search box, and each change cancels the wait before it. Here the loop only gets slower: one round takes 1.2 seconds, so 200 pages still send about 170 requests a second, for ever.',
      flow: {
        label: 'A one second wait slows the circle down but every answer still starts the next one',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, state, { ...api, tone: 'hot' }],
        hops: [
          { at: 'effect', note: 'The effect now waits a second before it asks.', tag: { effect: 'wait 1 s' } },
          { from: 'effect', to: 'api', label: 'GET reviews', note: 'The request still goes out.' },
          { from: 'api', to: 'state', label: 'setReviews', kind: 'response', note: 'The answer still changes the state.' },
          { from: 'state', to: 'comp', label: 'render again', kind: 'event', note: 'The render still builds another `query` object.' },
          { from: 'comp', to: 'effect', label: 'run again', kind: 'error', note: 'A new wait starts, and another request follows it.', tag: { api: '170 req/s' } },
        ],
      },
    },
    {
      id: 'plain-id',
      text: 'Depend on the product id inside `query`',
      correct: true,
      why: 'A number with the same value counts as unchanged, so renders no longer restart the effect. Use `productId` inside the effect too, or build the `query` object there, and list `[productId]`. A quick switch between products can still show a late answer unless the cleanup ignores it.',
      flow: {
        label: 'The effect depends on a number, so the render after the answer does not start another request',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, state, { ...api, tone: 'hot' }],
        hops: [
          { from: 'comp', to: 'effect', label: '[productId]', note: 'The list now holds a number, say 1.' },
          { from: 'effect', to: 'api', label: 'GET reviews', note: 'The first run sends one request.' },
          { from: 'api', to: 'state', label: 'setReviews', kind: 'response', note: 'The answer changes the state.' },
          { from: 'state', to: 'comp', label: 'render again', kind: 'event', note: 'The component renders, and the number is still 1.' },
          { at: 'effect', note: '1 equals 1, so React skips the effect. The next request waits for a different product.', set: { api: 'good' }, tag: { effect: 'skipped', api: 'calm' } },
        ],
      },
    },
  ],
  explainSimply:
    'You tell an assistant to phone the warehouse whenever you hand them a new note. After each call they rewrite the note with the same words, see a fresh sheet of paper, and phone again. Tell them to phone only when the product number on it changes.',
  costs:
    'You must list the values the effect really reads, and add to the list when it reads another. Reviews written after the page loaded do not appear until something fetches them again.',
  lesson: { track: 'frameworks', slug: 'effects' },
  bottleneck: 'api',
};
