import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const product: FlowNode = { id: 'prod', label: 'product part', sub: 'product team', x: 0.5, y: 4, w: 4.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'cart API', x: 9, y: 1, kind: 'server' };
const header: FlowNode = { id: 'head', label: 'header', sub: 'shell team', x: 18.5, y: 4, w: 4.5, kind: 'client' };

export const staleBadge: Scenario = {
  id: 'stale-badge',
  title: 'The header says zero',
  situation:
    'A shopper in a single tab presses “Add to cart”, and the server saves the item. The header still says 0 items until the page is reloaded, because it asks for the count only once, when it starts. The product part and the header are built separately, share only React, and each runs its own code.',
  question: 'How should the header learn that the cart changed?',
  problem: {
    label: 'The item is saved, but nothing tells the header, which still shows zero',
    w: 24,
    h: 8,
    nodes: [product, api, header],
    hops: [
      { from: 'head', to: 'api', label: 'count?', note: 'The header asks once, as the page starts.', tag: { head: '0 items' } },
      { from: 'prod', to: 'api', label: 'add mug', note: 'Later the shopper adds a mug.' },
      { from: 'api', to: 'prod', label: 'count: 1', kind: 'response', note: 'The server saves it and answers the product part.', tag: { prod: 'added' } },
      { at: 'head', note: 'The header heard none of this and shows the old number.', set: { head: 'hot' }, tag: { head: '0 items' } },
    ],
  },
  options: [
    {
      id: 'storage',
      text: 'Save the count in `localStorage`, and have the header watch `storage`',
      correct: false,
      why: 'The `storage` event is a good way to tell your other open tabs about a change. It does not fire in the tab that made the change. With one tab, the header hears nothing.',
      flow: {
        label: 'The count is saved in localStorage, but the storage event does not fire in the same tab',
        w: 24,
        h: 10,
        nodes: [product, api, { ...header, tone: 'hot' }, { id: 'store', label: 'localStorage', x: 9, y: 7.5, kind: 'cache' }],
        hops: [
          { from: 'prod', to: 'api', label: 'add mug', note: 'The item is saved on the server as before.' },
          { from: 'prod', to: 'store', label: 'count = 1', kind: 'data', note: 'The product part also writes the new count in the browser.', tag: { store: '1' } },
          { at: 'store', note: '`storage` would fire in other tabs of the shop. This tab made the change, so it gets no event.', tag: { store: 'no event here' } },
          { at: 'head', note: 'The header keeps waiting and shows the old number.', tag: { head: '0 items' } },
        ],
      },
    },
    {
      id: 'import',
      text: 'Import the header’s code into the product part and call it directly',
      correct: false,
      why: 'A direct call is the simplest choice when both pieces are in one build. Here the import is resolved when the product part is built, so the product part gets its own copy of the header’s code, with its own count. The header on screen never changes.',
      flow: {
        label: 'The product part updates its own copy of the header code, not the header on screen',
        w: 24,
        h: 10,
        nodes: [product, api, { ...header, tone: 'hot' }, { id: 'copy', label: 'header copy', sub: 'inside product', x: 9, y: 7.5, w: 4.5, kind: 'plain' }],
        hops: [
          { from: 'prod', to: 'api', label: 'add mug', note: 'The item is saved on the server as before.' },
          { from: 'prod', to: 'copy', label: 'setCount(1)', note: 'The call goes to the copy that was built into the product part.' },
          { at: 'copy', note: 'The copy now holds 1, but it draws nothing on the screen.', tag: { copy: 'count 1' } },
          { at: 'head', note: 'The real header has its own count and shows the old number.', tag: { head: '0 items' } },
        ],
      },
    },
    {
      id: 'custom-event',
      text: 'Send a browser event after adding, and have the header listen for it',
      correct: true,
      why: 'The product part dispatches a `CustomEvent` such as `cart:changed` on `window`, with the new count in `detail`, and the header listens with `addEventListener`. The two share only the event’s name and shape. An event sent before the listener exists is lost, so the header starts listening first and still reads the count at the start. If an event arrives while that first answer is on its way, the header ignores the older answer.',
      flow: {
        label: 'After the item is saved, the product part sends an event and the header updates',
        w: 24,
        h: 8,
        nodes: [product, api, { ...header, tone: 'hot' }],
        hops: [
          { at: 'head', note: 'The header starts listening, then reads the count as before.', tag: { head: 'listening' } },
          { from: 'prod', to: 'api', label: 'add mug', note: 'The shopper adds a mug.' },
          { from: 'api', to: 'prod', label: 'count: 1', kind: 'response', note: 'The server answers with the new total.' },
          { from: 'prod', to: 'head', label: 'cart:changed', kind: 'event', note: 'The event carries that total. The product part needs none of the header’s code.', set: { head: 'good' }, tag: { head: '1 item' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two neighbours cannot see into each other’s flats. One rings a bell in the shared hallway and says “there is a parcel”, and whoever cares comes out. Neither needs a key to the other’s door.',
  costs:
    'The event’s name and data are now a promise between two teams, and no compiler checks it across their builds. A misspelled name fails silently, and each listener must be removed when its part goes away. The event also stays in its own tab, so other open tabs show the old count until they are reloaded.',
  lesson: { track: 'frontend', slug: 'dp-observer-pubsub' },
  bottleneck: 'head',
};
