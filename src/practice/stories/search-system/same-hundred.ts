import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', sub: 'limit 1,000/s', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };
const cache: FlowNode = { id: 'cache', label: 'cache', x: 5.8, y: 0.3, w: 4, h: 2, kind: 'cache' };

export const sameHundred: Scenario = {
  id: 'same-hundred',
  title: 'The sale adverts fill the engine',
  situation:
    'Sale adverts link straight to search results, so 100 search texts now make up 70% of the 900 searches a second, and the engine can answer 1,000. It spends its time finding and scoring the matches afresh every time, although all visitors get the same list for the same text. No visitor sends more than a few searches a minute.',
  question: 'How do you give the engine room again?',
  problem: {
    label: 'The same hundred searches are worked out by the engine again and again',
    w: 24,
    h: 10,
    nodes: [box, api, engine],
    hops: [
      { from: 'box', to: 'api', label: 'summer sale', note: 'A visitor arrives from an advert.' },
      { from: 'api', to: 'engine', label: '900/s', note: 'Every search goes to the engine, new or not.' },
      { at: 'engine', note: 'It works out the list for “summer sale” again, a moment after the last time.', set: { engine: 'hot' }, tag: { engine: 'near its limit' } },
      { from: 'engine', to: 'api', label: 'same list', kind: 'response', note: 'The answer is slow and identical to the one before.' },
    ],
  },
  options: [
    {
      id: 'visitor-limit',
      text: 'Let each visitor send only 10 searches in any one minute',
      correct: false,
      why: 'A limit per visitor protects the engine from a script or one very busy client. Here the load comes from a great many visitors who each send a few searches, so almost nobody reaches 10.',
      flow: {
        label: 'No visitor reaches the limit, so the engine gets the same load',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'summer sale', note: 'A visitor sends one search.' },
          { at: 'api', note: 'It is far below 10 a minute, so it passes.', tag: { api: 'allowed' } },
          { from: 'api', to: 'engine', label: 'still 900/s', note: 'Nearly all searches pass in the same way.' },
          { at: 'engine', note: 'The work has not changed.', tag: { engine: 'near its limit' } },
        ],
      },
    },
    {
      id: 'fewer-fields',
      text: 'Return only the name, price and picture of each match',
      correct: false,
      why: 'Smaller answers save network traffic and time spent reading them, which helps on slow phones. The engine still has to find and score the matches for every search, and that is where its time goes.',
      flow: {
        label: 'Smaller answers leave the engine to find and score every search as before',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'summer sale', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'fewer fields', note: 'The API asks for three fields per product.' },
          { at: 'engine', note: 'It still finds and scores all the matches first.', tag: { engine: 'near its limit' } },
          { from: 'engine', to: 'api', label: 'smaller list', kind: 'response', note: 'The answer is lighter, but it cost about as much to make.' },
        ],
      },
    },
    {
      id: 'cache',
      text: 'Store each result list in a cache and reuse it for a minute',
      correct: true,
      why: 'A popular search then reaches the engine about once a minute, and everyone else gets the stored list. Put everything that changes the answer into the key: the words, filters, sort order and page. The other 30%, about 270 a second, still go to the engine, far below its limit.',
      flow: {
        label: 'A stored list answers the popular search, so most searches never reach the engine',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }, cache],
        hops: [
          { from: 'box', to: 'api', label: 'summer sale', note: 'A visitor arrives from an advert.' },
          { from: 'api', to: 'cache', label: 'stored?', note: 'The key holds the words, filters and page.' },
          { from: 'cache', to: 'api', label: 'stored list', kind: 'response', note: 'Someone searched this within the last minute.', tag: { cache: 'hit' } },
          { from: 'api', to: 'box', label: 'list, fast', kind: 'response', note: 'The visitor gets the stored list at once.' },
          { from: 'api', to: 'engine', label: 'about 270/s', note: 'Mostly the other searches get this far, plus one refill per popular text each minute.', set: { engine: 'good' }, tag: { engine: 'keeping up' } },
        ],
      },
    },
  ],
  explainSimply:
    'If hundreds of people ask a shop assistant where the sale shelf is, the assistant does not go and check each time. They put up a sign and look again every minute.',
  costs:
    'A new price or a sold-out product can stay in a list for up to a minute, so checkout must read price and stock from Postgres. When a popular entry runs out, many requests can miss at once, and several API processes need one shared cache to get the full benefit.',
  lesson: { track: 'backend', slug: 'app-caching' },
  bottleneck: 'engine',
};
