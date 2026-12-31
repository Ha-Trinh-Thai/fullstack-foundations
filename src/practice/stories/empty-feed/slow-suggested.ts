import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'readers', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 8.5, y: 4, w: 4, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'feed store', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const suggest: FlowNode = { id: 'sug', label: 'suggestions', sub: 'people to follow', x: 19, y: 7.5, w: 4.5, h: 2, kind: 'external' };
const nodes = [reader, api, store, suggest];

export const slowSuggested: Scenario = {
  id: 'slow-suggested',
  title: 'Strangers hold up your friends',
  situation:
    'Under the posts, the page shows “people you may know”, which the feed API fetches from a separate service on every load before it answers. That service normally replies in 50 ms, but for the past hour it has replied to nothing, and each feed waits out the 10 second time limit. The posts themselves are ready in a few milliseconds, and the other team cannot say when their service will be back.',
  question: 'What do you change in the feed API?',
  problem: {
    label: 'Every feed waits ten seconds for a service that does not answer',
    w: 24,
    h: 10,
    nodes,
    hops: [
      { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the page.' },
      { from: 'api', to: 'store', label: 'read my list', kind: 'data', note: 'The posts are ready almost at once.' },
      { from: 'api', to: 'sug', label: 'who to follow?', note: 'The API asks for suggestions too.', set: { sug: 'down' }, tag: { sug: 'hung' } },
      { at: 'api', note: 'At 500 opens a second, about 5,000 requests are soon left waiting.', set: { api: 'hot' }, tag: { api: '5,000 waiting' } },
      { from: 'api', to: 'reader', label: 'after 10 s', kind: 'error', note: 'Most readers have given up by now.', set: { reader: 'hot' } },
    ],
  },
  options: [
    {
      id: 'retry-three',
      text: 'Retry it up to three more times whenever a call fails',
      correct: false,
      why: 'A retry helps with a rare, passing fault, where the next attempt is likely to work. This service is answering nothing. Four attempts of 10 seconds make each reader wait 40, and send it four times the calls while it is in trouble.',
      flow: {
        label: 'Retries multiply the wait and the load on the hung service',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the page.' },
          { from: 'api', to: 'sug', label: 'ask', note: 'The first try gets nothing for 10 seconds.', set: { sug: 'down' } },
          { from: 'api', to: 'sug', label: '3 more tries', note: 'Each of them waits 10 seconds as well.', tag: { sug: '4x calls' } },
          { from: 'api', to: 'reader', label: 'after 40 s', kind: 'error', note: 'The page is now four times slower.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'skip-it',
      text: 'Skip it for a while and send the feed without it',
      correct: true,
      why: 'Put a circuit breaker on this call, with a short time limit such as 300 ms. Once half of the recent calls fail, it opens and the API answers with the posts alone, without asking. After 30 seconds or so it lets a few trial calls through, and closes again if they succeed.',
      flow: {
        label: 'An open breaker sends the feed at once and tries the service again later',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'api', to: 'sug', label: 'ask, 300 ms', note: 'The first calls give up quickly and are counted as failures.', set: { sug: 'down' } },
          { at: 'api', note: 'Too many have failed, so the breaker opens.', set: { api: 'good' }, tag: { api: 'breaker open' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'The next reader is not made to wait.' },
          { from: 'api', to: 'store', label: 'read my list', kind: 'data', note: 'Only the posts are fetched.' },
          { from: 'api', to: 'reader', label: 'posts only', kind: 'response', note: 'The page is quick, with no suggestions shelf.', set: { reader: 'good' }, tag: { reader: 'fast again' } },
          { from: 'api', to: 'sug', label: 'trial, later', note: 'Now and then a few calls check whether it has recovered.' },
        ],
      },
    },
    {
      id: 'longer-limit',
      text: 'Raise the time limit to 30 seconds so it can reply',
      correct: false,
      why: 'A longer limit helps a call that is slow but would finish, and whose answer you truly need. This one has finished nothing for an hour, and suggestions are an extra. Readers would wait three times as long, and more requests would pile up.',
      flow: {
        label: 'A longer limit only makes each reader wait longer',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the page.' },
          { from: 'api', to: 'sug', label: 'ask, 30 s', note: 'The service is given more time.', set: { sug: 'down' }, tag: { sug: 'still hung' } },
          { at: 'api', note: 'Waiting requests now pile up three times as high.', set: { api: 'hot' }, tag: { api: '15,000 waiting' } },
          { from: 'api', to: 'reader', label: 'after 30 s', kind: 'error', note: 'No suggestions arrive, and the posts were held back.', set: { reader: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'If the shop next door never picks up the phone, you do not keep your own customers waiting while it rings. You stop calling for a bit, serve people without it, and try again later.',
  costs:
    'Readers get no suggestions while the breaker is open. You must choose when it opens and closes, and watch it, or a broken service can stay hidden for days. The first calls after a fault still wait up to the time limit.',
  lesson: { track: 'system-design', slug: 'circuit-breaker-in-practice' },
  bottleneck: 'reader',
};
