import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'script', sub: '20 products', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const api: FlowNode = { id: 'api', label: 'API', sub: '200 ms a check', x: 9.5, y: 1, w: 5, h: 2, kind: 'server' };
const page: FlowNode = { id: 'page', label: 'page', sub: 'stock list', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const oneByOne: Scenario = {
  id: 'one-by-one',
  title: 'Four seconds for a stock list',
  situation:
    'A basket page runs `for (const id of ids) results.push(await checkStock(id));` for 20 products, then shows the `count` from each result. One check takes 200 ms, yet the list appears after about 4 s. No check needs another’s answer, and the shop uses HTTP/2, so the browser can send all 20 requests at once.',
  question: 'How do you get the list on screen much sooner, with the right counts?',
  problem: {
    label: 'Each check is sent only after the one before has answered, so the waits add up',
    w: 24,
    h: 10,
    nodes: [script, api, page],
    hops: [
      { from: 'script', to: 'api', label: 'check 1', note: 'The loop sends one request and stops at `await`.' },
      { from: 'api', to: 'script', label: 'count 1', kind: 'response', note: 'The answer takes 200 ms to come.' },
      { from: 'script', to: 'api', label: 'check 2', note: 'Only now is the next request sent.', tag: { api: '18 to go' } },
      { from: 'script', to: 'page', label: 'list at 4 s', kind: 'error', note: 'Twenty waits of 200 ms follow one another.', set: { page: 'hot' }, tag: { page: '4 s' } },
    ],
  },
  options: [
    {
      id: 'own-function',
      text: 'Move the loop into an `async` function of its own',
      correct: false,
      why: 'A function of its own can make the page code easier to read and test. The `await` inside it still pauses the loop on every pass. The 20 waits still follow one another.',
      flow: {
        label: 'The loop in its own function still waits for each answer before the next request',
        w: 24,
        h: 10,
        nodes: [{ ...script, sub: 'own function' }, api, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: 'check 1', note: 'The new function runs the same loop.' },
          { from: 'api', to: 'script', label: 'count 1', kind: 'response', note: 'It waits here before going round again.' },
          { from: 'script', to: 'api', label: 'check 2', note: 'The requests still leave one at a time.' },
          { from: 'script', to: 'page', label: 'list at 4 s', kind: 'error', note: 'The page is no faster than before.', tag: { page: '4 s' } },
        ],
      },
    },
    {
      id: 'all-first',
      text: 'Start all 20 checks, then `await Promise.all`',
      correct: true,
      why: 'Write `await Promise.all(ids.map((id) => checkStock(id)))`. All 20 requests start before anything waits, so their 200 ms overlap, and the results keep the order of the ids. If one check fails, the whole group rejects, so catch that and say the stock could not be loaded.',
      flow: {
        label: 'All checks start together, so the list is ready after about one wait',
        w: 24,
        h: 10,
        nodes: [script, api, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: '20 checks', note: 'Every request is sent without waiting for the others.' },
          { at: 'api', note: 'The API works on them side by side.', tag: { api: '20 at once' } },
          { from: 'api', to: 'script', label: '20 counts', kind: 'response', note: '`Promise.all` fulfils once the last answer is in.' },
          { from: 'script', to: 'page', label: 'list at 200 ms', kind: 'response', note: 'The waits overlapped instead of adding up.', set: { page: 'good' }, tag: { page: '0.2 s' } },
        ],
      },
    },
    {
      id: 'no-await',
      text: 'Delete the `await` and change nothing else',
      correct: false,
      why: 'Without `await` the 20 requests do start together. But `results` then holds promises, not answers, so every `count` reads `undefined`. The page is drawn before any check has come back.',
      flow: {
        label: 'The list is drawn at once from unfinished promises, so every count is missing',
        w: 24,
        h: 10,
        nodes: [script, api, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: '20 checks', note: 'The requests all leave at once.' },
          { from: 'script', to: 'page', label: 'undefined', kind: 'error', note: 'The script goes on at once and reads `count` from 20 promises.', tag: { page: 'no counts' } },
          { from: 'api', to: 'script', label: 'too late', kind: 'response', note: 'The answers arrive 200 ms later, and nothing draws the list again.' },
        ],
      },
    },
  ],
  explainSimply:
    'You have 20 letters to post and replies to collect. Posting one, waiting for its reply and only then posting the next takes ages. Post them all, then wait for the replies together.',
  costs:
    'The API and database now get 20 requests at the same moment, so for hundreds of products send smaller groups or ask for all ids in one request. Without HTTP/2 a browser usually sends only about six at a time to one server, so the gain is smaller.',
  lesson: { track: 'frontend', slug: 'promises-async' },
  bottleneck: 'page',
};
