import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 3, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3, w: 4, h: 2, kind: 'server' };
const cache: FlowNode = { id: 'cache', label: 'product cache', sub: 'in API memory', x: 18.5, y: 3, w: 4.8, h: 2, kind: 'cache' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 9, y: 8, w: 4, h: 2, kind: 'db' };

export const fullMemory: Scenario = {
  id: 'full-memory',
  title: 'The cache that only grows',
  situation:
    'The API stores each product it loads, about 50 KB, in its own memory and never removes any, so at busy times it stops within ten minutes. There is room for 200 MB of these, which is 4,000 products. The shop’s bestseller was the first one stored after the last start and is read every second.',
  question: 'When the 4,000 places are taken, what should make room for a new product?',
  problem: {
    label: 'Every newly read product is added to the cache and nothing leaves, until the API stops',
    w: 24,
    h: 10.5,
    nodes: [shoppers, api, cache, db],
    hops: [
      { from: 'shop', to: 'api', label: 'product pages', note: 'Shoppers look at more and more different products.' },
      { from: 'api', to: 'db', label: 'load product', kind: 'data', note: 'A product not yet stored is read from Postgres.' },
      { from: 'api', to: 'cache', label: 'store 50 KB', kind: 'data', note: 'It is kept, and nothing is ever taken out.', set: { cache: 'hot' }, tag: { cache: 'keeps growing' } },
      { at: 'cache', note: 'Within ten minutes the memory is full.', set: { cache: 'down' }, tag: { cache: 'no memory' } },
      { from: 'api', to: 'shop', label: 'server stops', kind: 'error', note: 'The process dies and shoppers get errors.', set: { api: 'down' } },
    ],
  },
  options: [
    {
      id: 'empty-all',
      text: 'Empty the whole cache each time it is full',
      correct: false,
      why: 'This is very simple and it does keep memory within bounds. But every product becomes a miss at the same moment, the popular ones too. Postgres gets a rush of loads and pages slow down, again and again.',
      flow: {
        label: 'The full cache is emptied and every popular product has to be loaded again at once',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...cache, tone: 'hot' }, db],
        hops: [
          { at: 'cache', note: 'The 4,001st product arrives, so everything is thrown out.', tag: { cache: 'empty' } },
          { from: 'shop', to: 'api', label: 'popular pages', note: 'Shoppers keep asking for the usual favourites.' },
          { from: 'api', to: 'cache', label: 'all misses', kind: 'error', note: 'None of them is there, not even the bestseller.' },
          { from: 'api', to: 'db', label: 'many loads', kind: 'error', note: 'Postgres has to load them all again.', set: { db: 'hot' }, tag: { db: 'rush' } },
          { from: 'api', to: 'shop', label: 'slow pages', kind: 'error', note: 'Shoppers wait until the cache has filled up again.' },
        ],
      },
    },
    {
      id: 'oldest-use',
      text: 'Drop the product unused for the longest',
      correct: true,
      why: 'This is an LRU cache: every read moves a product to the “recent” end, and the one at the other end goes. The bestseller is read every second, so it stays at the recent end. A map plus a linked list does each read and removal in constant time on average.',
      flow: {
        label: 'Reading a product marks it as recent, so the one left unread the longest is removed',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...cache, tone: 'down' }, db],
        hops: [
          { from: 'shop', to: 'api', label: 'bestseller', note: 'The bestseller is read once more.', set: { cache: 'normal' } },
          { from: 'api', to: 'cache', label: 'get, mark recent', note: 'The read moves it to the recent end.', tag: { cache: '4,000 of 4,000' } },
          { from: 'api', to: 'db', label: 'new product', kind: 'data', note: 'A product that is not stored is loaded as before.' },
          { from: 'api', to: 'cache', label: 'add, drop one', kind: 'data', note: 'It takes the place of the one nobody has read for longest.', set: { cache: 'good' }, tag: { cache: '200 MB' } },
          { from: 'api', to: 'shop', label: 'fast page', kind: 'response', note: 'Memory stays level and the favourites stay stored.' },
        ],
      },
    },
    {
      id: 'first-added',
      text: 'Drop the product that was added first',
      correct: false,
      why: 'Removing in order of arrival is easy and keeps memory within bounds. It ignores how often a product is read, so the first to go is the bestseller. It is loaded again, then dropped again when its turn comes round, like every other favourite.',
      flow: {
        label: 'Removing by arrival throws out the bestseller although it is read every second',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...cache, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'cache', label: 'add 4,001st', kind: 'data', note: 'Room is needed, so the earliest arrival is removed.', tag: { cache: 'bestseller out' } },
          { from: 'shop', to: 'api', label: 'bestseller', note: 'A second later someone asks for it.' },
          { from: 'api', to: 'cache', label: 'miss', kind: 'error', note: 'Being popular did not protect it.' },
          { from: 'api', to: 'db', label: 'load again', kind: 'error', note: 'Postgres repeats work it had already done, for one favourite after another.', tag: { db: 'reloads' } },
        ],
      },
    },
  ],
  explainSimply:
    'On a small desk you keep the papers you keep reaching for. When a new one needs space, you put away the one you have not touched for the longest time.',
  costs:
    'Every read now updates the order too, so there is more code and some extra memory. One pass over every product, by a search engine’s crawler for example, can still push the favourites out. It also does nothing about out-of-date prices, which need their own time limit.',
  lesson: { track: 'generic-cs', slug: 'lru-cache' },
  bottleneck: 'cache',
};
