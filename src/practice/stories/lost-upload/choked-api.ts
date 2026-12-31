import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const seller: FlowNode = { id: 'seller', label: 'sellers', x: 0.3, y: 0.8, w: 3.6, h: 2, kind: 'client' };
const shopper: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 6, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', sub: '1 Gbit/s line', x: 9.5, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 0.8, w: 4.2, h: 2, kind: 'db' };
const db: FlowNode = { id: 'db', label: 'database', x: 19, y: 6, w: 4.2, h: 2, kind: 'db' };

export const chokedApi: Scenario = {
  id: 'choked-api',
  title: 'The whole shop crawls when videos arrive',
  situation:
    'While sellers send product videos, every page of the shop is slow, even for people who only browse. The API does nothing with a video except pass it on to the file store, and right now 50 are arriving at 20 Mbit/s each at a server with a 1 Gbit/s network line. Its memory is at 30% and its CPU is low.',
  question: 'How do you give shoppers a fast shop again?',
  problem: {
    label: 'Fifty videos pass through the API server, fill its network line and leave shoppers waiting',
    w: 24,
    h: 9,
    nodes: [seller, shopper, api, store, db],
    hops: [
      { from: 'seller', to: 'api', label: '50 videos', kind: 'data', note: '50 uploads at 20 Mbit/s are 1,000 Mbit/s, which is the whole line.' },
      { from: 'api', to: 'store', label: 'pass on', kind: 'data', note: 'The API sends every byte on to the file store without changing it.' },
      { at: 'api', note: 'Memory and CPU have plenty of room. The network line does not.', set: { api: 'hot' }, tag: { api: 'line full' } },
      { from: 'shop', to: 'api', label: 'GET /products', note: 'A shopper’s small request has to share the same full line.' },
      { from: 'api', to: 'shop', label: 'page, slow', kind: 'response', note: 'The answer crawls out between the video traffic.' },
    ],
  },
  options: [
    {
      id: 'more-memory',
      text: 'Double the memory of the API server so it can hold more uploads',
      correct: false,
      why: 'More memory helps when a server keeps whole files in memory and runs short. This one uses 30%, so memory is not what is running out. The same videos still cross the same network line.',
      flow: {
        label: 'With twice the memory the network line is just as full',
        w: 24,
        h: 9,
        nodes: [seller, shopper, { ...api, tone: 'hot' }, store, db],
        hops: [
          { at: 'api', note: 'The server gets twice the memory. Most of it stays empty.', tag: { api: 'memory 15%' } },
          { from: 'seller', to: 'api', label: '50 videos', kind: 'data', note: 'They arrive as before and fill the line.' },
          { from: 'shop', to: 'api', label: 'GET /products', note: 'Shoppers still queue behind the video traffic.' },
          { from: 'api', to: 'shop', label: 'page, slow', kind: 'response', note: 'Nothing has changed for them.', tag: { api: 'line full' } },
        ],
      },
    },
    {
      id: 'longer-uploads',
      text: 'Let each upload run for longer before the API gives up on it',
      correct: false,
      why: 'A longer limit helps sellers on slow connections whose uploads are cut off before the end. Nothing here is being cut off. Slow uploads may now stay longer, so the line can stay full for longer too.',
      flow: {
        label: 'A longer time limit keeps uploads on the line for even longer',
        w: 24,
        h: 9,
        nodes: [seller, shopper, { ...api, tone: 'hot' }, store, db],
        hops: [
          { at: 'api', note: 'The time limit for uploads goes up.', tag: { api: 'longer limit' } },
          { from: 'seller', to: 'api', label: '50 videos', kind: 'data', note: 'The same videos take the same share of the line.' },
          { from: 'api', to: 'store', label: 'pass on', kind: 'data', note: 'Every byte still goes through the API.' },
          { from: 'api', to: 'shop', label: 'page, slow', kind: 'response', note: 'Shoppers wait as long as before.', tag: { api: 'line full' } },
        ],
      },
    },
    {
      id: 'direct-upload',
      text: 'Have the browser send every video straight to the file store',
      correct: true,
      why: 'The API still checks who the seller is, records the video as pending and signs a link: a `pre-signed URL` that allows one upload to one place for a short time, say 15 minutes. The browser sends the bytes to the file store with it. The API handles a few small requests per video, so its line is free for shoppers.',
      flow: {
        label: 'The API only signs a link, and the video goes from the browser to the file store',
        w: 24,
        h: 9,
        nodes: [seller, shopper, { ...api, tone: 'hot' }, store, db],
        hops: [
          { from: 'seller', to: 'api', label: 'may I upload?', note: 'The browser sends a tiny request first.' },
          { from: 'api', to: 'db', label: 'row: pending', kind: 'data', note: 'The API checks the seller and notes which file is expected.' },
          { from: 'api', to: 'seller', label: 'signed link', kind: 'response', note: 'The link works for one file and expires soon.' },
          { from: 'seller', to: 'store', label: 'video', kind: 'data', note: 'The bytes never touch the API server.', tag: { store: 'receiving' } },
          { from: 'shop', to: 'api', label: 'GET /products', note: 'A shopper asks while videos are uploading.' },
          { from: 'api', to: 'shop', label: 'page, fast', kind: 'response', note: 'The line is nearly empty, so the page leaves at once.', set: { api: 'good' }, tag: { api: 'line free' } },
        ],
      },
    },
  ],
  explainSimply:
    'Every delivery lorry was driving through the shop’s front door to reach the warehouse, and customers could not get in. Now the desk hands the driver a pass for the warehouse gate, and the door is for customers again.',
  costs:
    'The file store must be set to accept uploads from your shop’s pages. The API no longer sees the bytes, so after the upload it must check that the file really arrived and how big it is before marking it ready. Anyone holding the link can use it until it expires.',
  lesson: { track: 'system-design', slug: 'files' },
  bottleneck: 'api',
};
