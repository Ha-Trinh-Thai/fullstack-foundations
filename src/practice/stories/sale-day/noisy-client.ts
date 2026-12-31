import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const script: FlowNode = { id: 'bot', label: 'one client', x: 0.3, y: 6, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: '1,000 req/s max', x: 19, y: 3.5, kind: 'server' };

export const noisyClient: Scenario = {
  id: 'noisy-client',
  title: 'Slow for everyone, all of a sudden',
  situation:
    'Every page is slow again. The rush is over and the shop is back to two API servers, which handle about 1,000 requests a second together, but 3,300 are arriving. The logs show that 3,000 of them carry the same API key and ask for a different search each time.',
  question: 'Real shoppers are waiting. What do you do first?',
  problem: {
    label: 'One client sends 3,000 requests a second and shoppers, who send only 300, are slowed down too',
    w: 24,
    h: 10,
    nodes: [shoppers, script, api],
    hops: [
      { from: 'shop', to: 'api', label: '300 req/s', note: 'Normal shoppers are well within what the servers can do.' },
      { from: 'bot', to: 'api', label: '3,000 req/s', note: 'One client sends ten times as much, in a tight loop.' },
      { at: 'api', note: '3,300 arrive and about 1,000 get done. The rest queue and time out.', set: { api: 'hot' }, tag: { api: 'overloaded' } },
      { from: 'api', to: 'shop', label: 'timeout', kind: 'error', note: 'The servers treat all requests alike, so shoppers suffer too.' },
    ],
  },
  options: [
    {
      id: 'rate-limit',
      text: 'Limit each client to 100 requests a minute',
      correct: true,
      why: 'The extra requests are turned away cheaply, before they reach the API servers. Shoppers stay under the limit and get fast pages again. Each request over the limit gets a 429 reply with `Retry-After`, which tells the client how long to wait.',
      flow: {
        label: 'A rate limiter answers the noisy client with 429 and lets shoppers through',
        w: 24,
        h: 10,
        nodes: [shoppers, script, { ...api, tone: 'hot' }, { id: 'limit', label: 'rate limiter', sub: '100 / min per client', x: 9.5, y: 3.5, w: 4.5, h: 2, kind: 'pattern' }],
        hops: [
          { from: 'shop', to: 'limit', label: '300 req/s', note: 'Each shopper is counted separately, by user id or IP address, and is far below 100 requests a minute.' },
          { from: 'bot', to: 'limit', label: '3,000 req/s', note: 'The noisy client uses up its 100 requests almost at once.' },
          { from: 'limit', to: 'bot', label: '429', kind: 'error', note: 'The rest get 429 and `Retry-After`, which is very cheap to send.', tag: { limit: 'blocking extras' } },
          { from: 'limit', to: 'api', label: '302 req/s', note: 'The servers now see the shoppers plus about 2 requests a second from the client.', set: { api: 'good' }, tag: { api: '30% busy' } },
          { from: 'api', to: 'limit', label: 'fast pages', kind: 'response', note: 'Replies go back the same way, and shoppers get their pages quickly again.' },
        ],
      },
    },
    {
      id: 'cache-all',
      text: 'Cache every API response, so repeated requests cost less',
      correct: false,
      why: 'Caching helps a lot when many requests ask for the same thing. This client asks something new each time, so it almost always misses. Caching every response is also risky, because one shopper could be shown another’s cart.',
      flow: {
        label: 'A cache misses on each new search, so the API servers stay overloaded',
        w: 24,
        h: 10,
        nodes: [shoppers, script, { ...api, tone: 'hot' }, { id: 'cache', label: 'cache', x: 12, y: 7.5, kind: 'cache' }],
        hops: [
          { from: 'bot', to: 'api', label: 'new search', note: 'Every request from the client is different.' },
          { from: 'api', to: 'cache', label: 'seen before?', note: 'The API looks in the cache first.' },
          { from: 'cache', to: 'api', label: 'miss', kind: 'error', note: 'It almost never has the answer, so the API does the full work anyway.', tag: { cache: 'misses' } },
          { from: 'shop', to: 'api', label: '300 req/s', note: 'Shoppers join the same long queue.', tag: { api: 'overloaded' } },
          { from: 'api', to: 'shop', label: 'timeout', kind: 'error', note: 'Pages are still slow.' },
        ],
      },
    },
    {
      id: 'add-servers',
      text: 'Double the number of API servers',
      correct: false,
      why: 'More servers do serve more requests, so some shoppers get through. But 2,000 a second is still less than 3,300, and you are paying to serve one client’s loop. The client can also speed up and take the new room.',
      flow: {
        label: 'Twice as many API servers are still overloaded by the one noisy client',
        w: 24,
        h: 10,
        nodes: [shoppers, script, { ...api, tone: 'hot' }, { ...api, id: 'api2', label: 'new servers', y: 7.5 }],
        hops: [
          { from: 'shop', to: ['api', 'api2'], label: '150 each', note: 'Capacity goes up to about 2,000 requests a second.' },
          { from: 'bot', to: ['api', 'api2'], label: '1,500 each', note: 'The client’s requests are shared out too.' },
          { at: ['api', 'api2'], note: '3,300 still arrive, so about 4 in 10 are not served in time.', set: { api: 'hot', api2: 'hot' }, tag: { api: 'overloaded', api2: 'overloaded' } },
          { from: 'api', to: 'shop', label: 'timeout', kind: 'error', note: 'Shoppers still wait, and the bill has doubled.' },
        ],
      },
    },
  ],
  explainSimply:
    'At a free tasting stand, one person keeps grabbing every sample. Making more samples mostly feeds that person. A rule of a few each, politely enforced, means everyone else gets some.',
  costs:
    'You must choose what counts as one client (an API key, a user id or an IP address, which a whole office may share) and how much is fair, and an honest heavy user may be turned away. With several gateways, they also need a shared counter, which is one more thing to run.',
  lesson: { track: 'system-design', slug: 'rate-limiting' },
  bottleneck: 'api',
};
