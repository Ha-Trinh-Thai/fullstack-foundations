import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 8.5, y: 4, kind: 'server' };
const cache: FlowNode = { id: 'cache', label: 'cache', sub: '30 s expiry', x: 19, y: 1, kind: 'cache' };
const db: FlowNode = { id: 'db', label: 'read copy', sub: 'Postgres', x: 19, y: 7.5, kind: 'db' };

export const cacheStampede: Scenario = {
  id: 'cache-stampede',
  title: 'A hiccup every half minute',
  situation:
    'Today’s deal page gets 600 views a second, and its cached data takes a heavy query half a second to build. Every 30 seconds the read copy of Postgres jumps to 100% busy, the same query is running over and over at once, and pages stall for a few seconds. The cache is only 40% full.',
  question: 'Between the spikes all is well. What do you change?',
  problem: {
    label: 'When the deal’s cached entry expires, every request misses and runs the same heavy query',
    w: 24,
    h: 10.5,
    nodes: [shoppers, api, cache, db],
    hops: [
      { from: 'shop', to: 'api', label: '600 views/s', note: 'Shoppers keep opening the deal.' },
      { from: 'api', to: 'cache', label: 'get deal', note: 'The entry has just reached 30 seconds and is gone.', tag: { cache: 'expired' } },
      { from: 'cache', to: 'api', label: 'miss', kind: 'error', note: 'So does every other request until someone stores a new entry. In half a second, that is 300 requests.' },
      { from: 'api', to: 'db', label: 'same query', kind: 'error', note: 'They all ask Postgres for the same thing. Each copy of the query slows the others down.', set: { db: 'hot' }, tag: { db: '100% busy' } },
      { from: 'api', to: 'shop', label: 'stalled pages', kind: 'error', note: 'Pages wait until one of the queries finishes and fills the cache.' },
    ],
  },
  options: [
    {
      id: 'one-refresh',
      text: 'Let one request rebuild the entry while others get the old copy',
      correct: true,
      why: 'Keep each entry for a few minutes, but treat it as due for renewal after 30 seconds. The first request to find it due takes a short lock in the cache and runs the query, while the rest, on both servers, are answered with the old data. Postgres sees one query instead of hundreds.',
      flow: {
        label: 'One request takes a lock and rebuilds the entry while all others are served the old data',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, cache, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'cache', label: 'get deal', note: 'The entry is over 30 seconds old but still stored.', tag: { cache: 'due, kept' } },
          { from: 'api', to: 'cache', label: 'take lock', note: 'One request gets the lock. It expires by itself in case that server dies.' },
          { from: 'api', to: 'db', label: 'one query', kind: 'data', note: 'Only the lock holder asks Postgres.', set: { db: 'good' }, tag: { db: '1 query' } },
          { from: 'cache', to: 'api', label: 'old copy', kind: 'response', note: 'Everyone else is answered at once with data a little over 30 seconds old.' },
          { from: 'api', to: 'cache', label: 'store new', kind: 'data', note: 'The fresh entry replaces the old one and the lock is released.', tag: { cache: 'fresh' } },
        ],
      },
    },
    {
      id: 'longer-life',
      text: 'Keep product entries for 10 minutes instead of only 30 seconds',
      correct: false,
      why: 'A longer lifetime means fewer rebuilds and suits data that rarely changes. The pile-up now comes every 10 minutes, but it is just as big each time. Prices and stock can also be 10 minutes out of date.',
      flow: {
        label: 'With a 10 minute lifetime the pile-up is rarer but just as large',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...cache, sub: '10 min expiry' }, { ...db, tone: 'hot' }],
        hops: [
          { at: 'cache', note: 'For almost 10 minutes everything is calm, and then the entry expires.', tag: { cache: 'expired' } },
          { from: 'shop', to: 'api', label: '600 views/s', note: 'The crowd is the same size as before.' },
          { from: 'api', to: 'db', label: 'same query', kind: 'error', note: 'All the requests that miss run the query together.', tag: { db: '100% busy' } },
          { from: 'api', to: 'shop', label: 'stalled pages', kind: 'error', note: 'The same stall, only less often.' },
        ],
      },
    },
    {
      id: 'bigger-cache',
      text: 'Give the cache four times the memory so the deal stays inside',
      correct: false,
      why: 'More memory helps when a full cache throws entries out to make room. This cache is only 40% full. The entry leaves because its 30 seconds are up, however much room there is.',
      flow: {
        label: 'A much larger cache still drops the entry after 30 seconds',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...cache, sub: '4x memory' }, { ...db, tone: 'hot' }],
        hops: [
          { at: 'cache', note: 'The cache now has far more free room.', tag: { cache: '10% full' } },
          { from: 'api', to: 'cache', label: 'get deal', note: 'After 30 seconds the entry has expired all the same.', tag: { cache: 'expired' } },
          { from: 'cache', to: 'api', label: 'miss', kind: 'error', note: 'Every request misses again.' },
          { from: 'api', to: 'db', label: 'same query', kind: 'error', note: 'Postgres gets the same pile of queries.', tag: { db: '100% busy' } },
        ],
      },
    },
  ],
  explainSimply:
    'When the price list on the counter gets old, not everyone should run to the office for a new one. One person goes, and the others keep reading the old list until that person is back.',
  costs:
    'On a busy page the data is only a little older than 30 seconds while it is renewed, but on a quiet one a shopper may be given a copy as old as the few minutes you keep it. With no old entry at all (a new deal, a restarted or cleared cache), there is nothing to hand out: let one request load it, make the others wait briefly for it, and fill important entries before a launch.',
  lesson: { track: 'system-design', slug: 'redis-cache-and-locks' },
  bottleneck: 'db',
};
