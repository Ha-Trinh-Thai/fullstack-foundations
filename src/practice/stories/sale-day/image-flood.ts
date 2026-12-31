import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const line: FlowNode = { id: 'line', label: 'your internet line', sub: '1 Gbit/s', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: 'CPU 25%', x: 18, y: 4, kind: 'server' };

export const imageFlood: Scenario = {
  id: 'image-flood',
  title: 'Slow pages, idle machines',
  situation:
    'The new sale banner leads to pages full of product photos, now far bigger files than before, and your API servers send 600 of them a second at 200 KB each. All the shop’s rented servers share one internet connection of 1 Gbit a second, the most your hosting plan allows, and it is almost full. CPU is at 25% and Postgres is calm.',
  question: 'Everything loads slowly. What do you do?',
  problem: {
    label: 'Photos take up almost all of the shop’s internet line, so every reply waits',
    w: 24,
    h: 10,
    nodes: [shoppers, line, api],
    hops: [
      { from: 'shop', to: 'line', label: '600 photos/s', note: 'Each page asks for several photos.' },
      { from: 'line', to: 'api', label: 'GET photo', note: 'The requests are tiny and reach the servers easily.' },
      { from: 'api', to: 'line', label: '120 MB/s', kind: 'data', note: '600 times 200 KB is 120 MB a second, or 960 Mbit. The pages themselves must share what is left.', set: { line: 'hot' }, tag: { line: 'nearly full' } },
      { from: 'line', to: 'shop', label: 'slow pages', kind: 'error', note: 'Photos and pages all queue for the same line.' },
    ],
  },
  options: [
    {
      id: 'more-servers',
      text: 'Add two more API servers to share the sending of the photos',
      correct: false,
      why: 'More servers help when the servers are busy, and these are at 25% CPU. All four would send through the same line, which is the part that is full.',
      flow: {
        label: 'Four API servers still send every photo through one full internet line',
        w: 24,
        h: 10,
        nodes: [shoppers, { ...line, tone: 'hot' }, api, { ...api, id: 'api2', label: 'two new servers', sub: 'same connection', x: 18, y: 7.5, w: 5 }],
        hops: [
          { from: 'line', to: ['api', 'api2'], label: 'GET photo', note: 'The requests are now shared between four servers.', tag: { api: 'CPU 13%' } },
          { from: 'api', to: 'line', label: 'photos', kind: 'data', note: 'The old servers send half as much as before.' },
          { from: 'api2', to: 'line', label: 'photos', kind: 'data', note: 'The new ones send the other half down the same line.', tag: { line: 'nearly full' } },
          { from: 'line', to: 'shop', label: 'slow pages', kind: 'error', note: 'The total is unchanged, and so is the wait.' },
        ],
      },
    },
    {
      id: 'cache-db',
      text: 'Cache the database results for longer, so pages build sooner',
      correct: false,
      why: 'That helps when pages are slow because the database is busy. Postgres is calm, and the photos do not come from it. The time is lost while bytes wait for room on the line.',
      flow: {
        label: 'Longer caching of database results leaves the internet line just as full',
        w: 24,
        h: 10,
        nodes: [shoppers, { ...line, tone: 'hot' }, api],
        hops: [
          { at: 'api', note: 'The servers now ask the database even less often.', tag: { api: 'CPU 24%' } },
          { from: 'shop', to: 'line', label: '600 photos/s', note: 'Shoppers ask for the same number of photos.' },
          { from: 'api', to: 'line', label: '120 MB/s', kind: 'data', note: 'The servers send the same number of bytes.', tag: { line: 'nearly full' } },
          { from: 'line', to: 'shop', label: 'slow pages', kind: 'error', note: 'Nothing has changed for the shopper.' },
        ],
      },
    },
    {
      id: 'cdn',
      text: 'Serve the photos from a CDN, a network of caching servers',
      correct: true,
      why: 'The CDN keeps copies in its own data centres and sends them over its own lines. The first request for a photo at each location still comes to your servers, and later ones are answered there. If 95 in 100 are answered by the CDN, photos need only about 48 Mbit a second of your line.',
      flow: {
        label: 'A CDN sends most photos itself and fetches each one from the shop only rarely',
        w: 24,
        h: 10,
        nodes: [shoppers, line, api, { id: 'cdn', label: 'CDN', x: 8, y: 0.5, w: 5, h: 2, kind: 'cache' }],
        hops: [
          { from: 'shop', to: 'cdn', label: 'GET photo', note: 'Photo addresses now point at the CDN.' },
          { from: 'cdn', to: 'line', label: 'first time only', note: 'It has no copy yet, so it asks the shop.' },
          { from: 'line', to: 'api', label: 'GET photo', note: 'This one request reaches your servers, and the photo goes back to the CDN to be kept.' },
          { from: 'cdn', to: 'shop', label: 'photo', kind: 'response', note: 'Later shoppers nearby get it straight from the CDN.' },
          { at: 'line', note: 'Your line carries pages, plus the few photos the CDN still lacks.', set: { line: 'good' }, tag: { line: 'mostly free' } },
        ],
      },
    },
  ],
  explainSimply:
    'Your shop has one narrow door, and people keep queuing through it to collect the same leaflet. Leave stacks of the leaflet in other shops around town, and only the people who need to be inside use your door.',
  costs:
    'A CDN is another service to pay for. A changed photo can stay old in its copies, so give each new version a new file name. Its fetches come from a few addresses, so your per-client limit must not block them.',
  lesson: { track: 'system-design', slug: 'cdn' },
  bottleneck: 'line',
};
