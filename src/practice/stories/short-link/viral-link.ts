import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const visitors: FlowNode = { id: 'visitors', label: 'visitors', x: 0.3, y: 4, w: 3.2, h: 2, kind: 'client' };
const cdn: FlowNode = { id: 'cdn', label: 'CDN', x: 6.5, y: 4, w: 3.2, h: 2, kind: 'cache' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: '8 x 4,000/s', x: 12.8, y: 4, w: 4, h: 2, kind: 'server' };
const redis: FlowNode = { id: 'redis', label: 'Redis', x: 19.8, y: 0.8, w: 3.6, h: 2, kind: 'cache' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.8, y: 7.2, w: 3.6, h: 2, kind: 'db' };

export const viralLink: Scenario = {
  id: 'viral-link',
  title: 'One famous link',
  situation:
    'A celebrity posted one of the shop’s short links, it is now opened 40,000 times a second, and every other link has become slow. Your CDN passes all these clicks on to 8 API servers, which manage about 4,000 redirects a second each and have their CPU full. Redis answers every lookup while only 40% busy, and Postgres is quiet.',
  question: 'What do you do first?',
  problem: {
    label: 'Every click on one popular link passes through the CDN to the API servers, which are full',
    w: 24,
    h: 10,
    nodes: [visitors, cdn, api, redis, db],
    hops: [
      { from: 'visitors', to: 'cdn', label: '40,000/s', note: 'Nearly everyone is opening the same link.' },
      { from: 'cdn', to: 'api', label: 'all of them', note: 'Every click goes straight through to the shop’s own servers.' },
      { from: 'api', to: 'redis', label: 'same key', note: 'Redis copes easily with the lookups.', tag: { redis: '40% busy' } },
      { at: 'api', note: '40,000 arrive and 32,000 get done. Clicks on all links wait behind them.', set: { api: 'hot' }, tag: { api: 'CPU full' } },
    ],
  },
  options: [
    {
      id: 'cdn-minute',
      text: 'Let the CDN keep this one link’s redirect for up to a minute',
      correct: true,
      why: 'Send this link’s `302` with `Cache-Control: public, max-age=60`, and check that your CDN is set to store it. Each CDN location then asks your servers about once a minute and answers the other clicks itself. The copy runs out after 60 seconds, so this is not the lasting memory of a `301`.',
      flow: {
        label: 'The CDN keeps the redirect for a minute and answers most clicks, so the API servers have room again',
        w: 24,
        h: 10,
        nodes: [visitors, cdn, { ...api, tone: 'hot' }, redis, db],
        hops: [
          { from: 'cdn', to: 'api', label: 'first click', note: 'A location with no copy asks the shop.' },
          { from: 'api', to: 'cdn', label: '302, keep 60 s', kind: 'response', note: 'The answer says it may be reused for one minute.', tag: { cdn: 'has a copy' } },
          { from: 'visitors', to: 'cdn', label: '40,000/s', note: 'The same crowd arrives.' },
          { from: 'cdn', to: 'visitors', label: 'redirect', kind: 'response', note: 'The CDN answers these clicks without calling your servers.' },
          { at: 'api', note: 'The servers now have room for every other link.', set: { api: 'good' }, tag: { api: 'quiet again' } },
        ],
      },
    },
    {
      id: 'longer-redis',
      text: 'Keep this link in Redis for longer, so that it never drops out',
      correct: false,
      why: 'A longer lifetime helps when a popular key keeps expiring and sends lookups to the database. Here Redis already answers every lookup. Each click still needs an API server to take the request and write the reply.',
      flow: {
        label: 'Redis keeps the link longer, but every click still needs an API server',
        w: 24,
        h: 10,
        nodes: [visitors, cdn, { ...api, tone: 'hot' }, redis, db],
        hops: [
          { from: 'api', to: 'redis', label: 'keep longer', note: 'The key was already being found.', tag: { redis: 'long life' } },
          { from: 'visitors', to: 'cdn', label: '40,000/s', note: 'The same crowd arrives.' },
          { from: 'cdn', to: 'api', label: 'all of them', note: 'Every click still lands on the servers.' },
          { at: 'api', note: 'Their CPU stays full.', tag: { api: 'CPU full' } },
        ],
      },
    },
    {
      id: 'read-copy',
      text: 'Add a read copy of Postgres to share out the link lookups',
      correct: false,
      why: 'A read copy helps when the database is busy with lookups the cache cannot answer. Postgres is quiet here because Redis answers them. The busy part is the API servers, and this leaves their work unchanged.',
      flow: {
        label: 'A second copy of the database stands idle while the API servers stay full',
        w: 24,
        h: 12,
        nodes: [visitors, cdn, { ...api, tone: 'hot' }, redis, db, { id: 'replica', label: 'read copy', x: 12.8, y: 9.5, w: 4, h: 2, kind: 'db' }],
        hops: [
          { from: 'db', to: 'replica', label: 'copy data', kind: 'data', note: 'The new copy is filled.' },
          { from: 'visitors', to: 'cdn', label: '40,000/s', note: 'The same crowd arrives.' },
          { from: 'cdn', to: 'api', label: 'all of them', note: 'Lookups stop at Redis, so neither database is asked.', tag: { replica: 'idle' } },
          { at: 'api', note: 'The servers are as full as before.', tag: { api: 'CPU full' } },
        ],
      },
    },
  ],
  explainSimply:
    'Thousands of people keep asking the front desk where the same event is. Put a sign at every entrance and renew it each minute. People read the sign, and the desk can help with everything else.',
  costs:
    'The app no longer sees clicks answered by the CDN, so count them from the CDN’s logs. Browsers may reuse the redirect for that minute too, and those repeat clicks are not counted anywhere. A corrected or disabled link can live on for up to a minute.',
  lesson: { track: 'system-design', slug: 'cdn' },
  bottleneck: 'api',
};
