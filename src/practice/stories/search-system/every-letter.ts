import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', sub: 'limit 1,000/s', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };

export const everyLetter: Scenario = {
  id: 'every-letter',
  title: 'The search engine is flooded',
  situation:
    'The box sends a search on every letter, about 12 for each thing a shopper looks for, so the engine gets 2,400 searches a second and can answer 1,000. The page already cancels the older request, but the engine finishes that work anyway. Shoppers type quickly and seldom type the same text twice.',
  question: 'How do you bring the load under what the engine can answer?',
  problem: {
    label: 'Every letter becomes a search, and the engine works on answers that nobody will see',
    w: 24,
    h: 10,
    nodes: [shopper, box, api, engine],
    hops: [
      { from: 'shop', to: 'box', label: 't, th, the…', note: 'A shopper types “thermos flask” quickly.' },
      { from: 'box', to: 'api', label: 'search each time', note: 'Each letter sends a new search and cancels the one before.' },
      { from: 'api', to: 'engine', label: '2,400/s', note: 'Cancelling in the browser does not stop work the engine has started.' },
      { at: 'engine', note: 'More than twice as many searches arrive as it can answer.', set: { engine: 'hot' }, tag: { engine: 'overloaded' } },
      { from: 'engine', to: 'api', label: 'slow answers', kind: 'error', note: 'Searches queue or fail, including the last one, which the shopper is waiting for.' },
    ],
  },
  options: [
    {
      id: 'third-letter',
      text: 'Start searching only once the shopper has typed a third letter',
      correct: false,
      why: 'Skipping one and two letters is worth doing, because those searches match almost everything. But it removes only 2 of about 12 searches. That leaves 10 in 12, or 2,000 a second, still twice the limit.',
      flow: {
        label: 'Skipping the first two letters still sends twice as many searches as the engine can answer',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'box', label: 't, th', note: 'The first two letters send nothing.', tag: { box: 'waiting' } },
          { from: 'box', to: 'api', label: 'the, ther…', note: 'From the third letter on, every letter still sends a search.', tag: { box: '10 searches' } },
          { from: 'api', to: 'engine', label: '2,000/s', note: 'The load drops by one sixth.' },
          { at: 'engine', note: 'It can answer 1,000 a second, so it is still swamped.', tag: { engine: 'overloaded' } },
        ],
      },
    },
    {
      id: 'browser-memory',
      text: 'Have the browser remember past answers and reuse them if it can',
      correct: false,
      why: 'Remembering answers helps when the same shopper repeats a text, for example after deleting a letter. But shoppers seldom type the same text twice, and each new letter makes a text that browser has not seen. Nearly all searches still reach the engine.',
      flow: {
        label: 'Each new letter is a new text, so the browser has no stored answer and asks the engine',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'box', label: 'ther', note: 'The browser looks for a stored answer to this text.' },
          { at: 'box', note: 'This shopper has never typed it before, so there is none.', tag: { box: 'not stored' } },
          { from: 'box', to: 'api', label: 'search ther', note: 'The search is sent, and so is the next letter’s.' },
          { from: 'api', to: 'engine', label: 'nearly 2,400/s', note: 'Only rare repeats are saved.', tag: { engine: 'overloaded' } },
        ],
      },
    },
    {
      id: 'wait-for-pause',
      text: 'Send a search only when the shopper stops typing for 0.3 seconds',
      correct: true,
      why: 'This is a debounce: each letter restarts a timer, and only a quiet moment sends the search. With quick typing, about 2 searches are left instead of 12, so about 400 a second. In The Slow Page a longer wait did not fix answers arriving in the wrong order; here the fault is load, which waiting does cut, so keep cancelling as well.',
      flow: {
        label: 'A timer restarts on each letter, so only the pauses send searches',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'box', label: 't, th, the…', note: 'Each letter restarts a 0.3 second timer.', tag: { box: 'timer restarts' } },
          { at: 'box', note: 'The shopper stops for a moment, and only then does the timer run out.', tag: { box: 'timer fires' } },
          { from: 'box', to: 'api', label: 'about 2 searches', note: 'Typically one at a break in the middle and one at the end.' },
          { from: 'api', to: 'engine', label: 'about 400/s', note: 'That is well under the 1,000 the engine can answer.', set: { engine: 'good' }, tag: { engine: 'keeping up' } },
          { from: 'engine', to: 'api', label: 'results', kind: 'response', note: 'Answers come back promptly again. The search leaves 0.3 seconds after the typing stops.' },
        ],
      },
    },
  ],
  explainSimply:
    'A waiter who runs to the kitchen after every word of your order wears out the cook. A good waiter waits until you stop talking, then goes once.',
  costs:
    'Every result now comes 0.3 seconds later. How much load is left depends on how your shoppers type, so slow typists and busy days send more: keep watching the engine, and remember that this does not protect it from scripts that call the API directly.',
  lesson: { track: 'frameworks', slug: 'next-search-pagination' },
  bottleneck: 'engine',
};
