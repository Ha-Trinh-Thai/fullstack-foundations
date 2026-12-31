import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4.5, w: 3.6, h: 2, kind: 'client' };
const cdn: FlowNode = { id: 'cdn', label: 'CDN', x: 8, y: 4.5, w: 4, h: 2, kind: 'cache' };
const api: FlowNode = { id: 'api', label: 'API', x: 8, y: 0.4, w: 4, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 4.5, w: 4.2, h: 2, kind: 'db' };

export const oldPhotoStays: Scenario = {
  id: 'old-photo-stays',
  title: 'The blue kettle that stayed red',
  situation:
    'A seller replaced a red kettle’s photo with a blue one, yet days later shoppers still see red. Both photos were saved as `/photos/812.jpg`, which is sent with `max-age=31536000` (one year) and kept by the CDN and by browsers. Product pages are fetched fresh each time and take the photo’s address from the database.',
  question: 'How do you make every shopper see the blue kettle on their next visit?',
  problem: {
    label: 'The new photo is in the store, but the CDN and the browser keep the old one for a year',
    w: 24,
    h: 8,
    nodes: [shopper, cdn, api, store],
    hops: [
      { from: 'api', to: 'store', label: 'blue 812.jpg', kind: 'data', note: 'The new photo replaces the old file under the same name.' },
      { from: 'shop', to: 'api', label: 'product page', note: 'The page is new and names `/photos/812.jpg`, as it always did.' },
      { at: 'shop', note: 'The browser already holds a copy of that address and may use it for a year, without asking anyone.', set: { shop: 'hot' }, tag: { shop: 'red kettle' } },
      { at: 'cdn', note: 'The CDN’s copy is also still in date, so new visitors get red too.', set: { cdn: 'hot' }, tag: { cdn: 'red copy' } },
    ],
  },
  options: [
    {
      id: 'purge-cdn',
      text: 'Clear the CDN’s copy each time a seller replaces a photo',
      correct: false,
      why: 'A purge is the right tool when the CDN holds something that must go, and it would help first-time visitors here. It cannot reach into browsers. Anyone who has seen the red kettle keeps their own copy.',
      flow: {
        label: 'New visitors get the blue photo, but a returning browser still shows red',
        w: 24,
        h: 8,
        nodes: [{ ...shopper, tone: 'hot' }, cdn, api, store],
        hops: [
          { from: 'api', to: 'cdn', label: 'purge 812.jpg', kind: 'event', note: 'The CDN drops its red copy.', tag: { cdn: 'cleared' } },
          { from: 'cdn', to: 'store', label: 'next request', note: 'A first-time visitor now gets the blue photo.' },
          { at: 'shop', note: 'A returning shopper’s browser uses its own copy and never contacts the CDN.', tag: { shop: 'still red' } },
        ],
      },
    },
    {
      id: 'new-address',
      text: 'Give every newly uploaded photo an address of its own',
      correct: true,
      why: 'The blue photo is saved as, say, `/photos/812-b7f2.jpg`, and the database row is updated to point there. The fresh product page names an address that no browser or CDN has seen, so they all fetch it. The long cache time can stay, because a file at one address never changes.',
      flow: {
        label: 'The page names a new address, which no cache holds, so the blue photo is fetched',
        w: 24,
        h: 8,
        nodes: [{ ...shopper, tone: 'hot' }, cdn, api, store],
        hops: [
          { from: 'api', to: 'store', label: '812-b7f2.jpg', kind: 'data', note: 'The new photo gets a new name, and the product row is updated.' },
          { from: 'shop', to: 'api', label: 'product page', note: 'The fresh page names the new address.' },
          { from: 'shop', to: 'cdn', label: 'GET new photo', note: 'The browser has no copy, and neither has the CDN.' },
          { from: 'cdn', to: 'store', label: 'fetch', kind: 'data', note: 'The CDN gets it from the store.' },
          { from: 'cdn', to: 'shop', label: 'blue kettle', kind: 'response', note: 'The shopper sees the right colour.', set: { shop: 'good' }, tag: { shop: 'blue kettle' } },
        ],
      },
    },
    {
      id: 'short-cache',
      text: 'Cut the cache time on all photos from a year to 5 minutes',
      correct: false,
      why: 'A short cache time suits a file that must change at one address, and copies made from now on would expire quickly. Copies already stored were promised a year, and their holders do not ask again, so they never hear of the new time. It also sends far more requests to the CDN.',
      flow: {
        label: 'A browser that already holds the photo never learns of the shorter time',
        w: 24,
        h: 8,
        nodes: [{ ...shopper, tone: 'hot' }, cdn, api, store],
        hops: [
          { at: 'store', note: 'New responses now say `max-age=300`.', tag: { store: '5 min' } },
          { from: 'shop', to: 'api', label: 'product page', note: 'The page names the same photo address.' },
          { at: 'shop', note: 'The stored copy says one year. The browser uses it and sends no request.', tag: { shop: 'still red' } },
        ],
      },
    },
  ],
  explainSimply:
    'You told everyone they could keep your leaflet for a year, so nobody comes back to check it. Changing the leaflet in your drawer does nothing. Print the new one with a new number and point people to that number.',
  costs:
    'Old files stay in the store until something cleans them up. Every place that shows the photo must read the current address from the database, and an address pasted into an email or another site keeps showing the old picture.',
  lesson: { track: 'system-design', slug: 'cdn' },
  bottleneck: 'shop',
};
