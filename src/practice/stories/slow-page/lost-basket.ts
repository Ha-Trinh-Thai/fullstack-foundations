import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const first: FlowNode = { id: 'first', label: 'first tab', sub: 'the shop', x: 7.5, y: 1, w: 4.4, h: 2, kind: 'client' };
const second: FlowNode = { id: 'second', label: 'second tab', sub: 'the shop', x: 7.5, y: 7, w: 4.4, h: 2, kind: 'client' };
const store: FlowNode = { id: 'store', label: 'browser storage', sub: 'on this device', x: 18.5, y: 4, w: 4.8, h: 2, kind: 'db' };

export const lostBasket: Scenario = {
  id: 'lost-basket',
  title: 'Where did my basket go?',
  situation:
    'A shopper fills the basket, presses Ctrl+T for a new tab, types the shop’s address and finds the basket empty. It is also empty when they close the shop’s tab and come back the next day on the same computer. The code saves the basket to `sessionStorage` after every change, and shoppers need not log in.',
  question: 'How do you keep the basket for both visits?',
  problem: {
    label: 'The basket is saved for one tab only, so a second tab of the same shop finds nothing',
    w: 24,
    h: 10,
    nodes: [shopper, first, second, store],
    hops: [
      { from: 'shop', to: 'first', label: 'add 3 items', note: 'The shopper fills the basket in the first tab.', tag: { first: '3 items' } },
      { from: 'first', to: 'store', label: 'save', kind: 'data', note: 'It is written to `sessionStorage`, which belongs to this tab alone.', tag: { store: 'tab 1 only' } },
      { from: 'shop', to: 'second', label: 'new tab', note: 'The shopper opens the shop again in a tab of its own.' },
      { from: 'second', to: 'store', label: 'read basket', note: 'The new tab has its own, empty session store.' },
      { from: 'store', to: 'second', label: 'nothing', kind: 'error', note: 'The first tab’s items are not visible here.', set: { second: 'hot' }, tag: { second: 'empty basket' } },
    ],
  },
  options: [
    {
      id: 'save-on-close',
      text: 'Save it again just before the tab closes',
      correct: false,
      why: 'A last save helps when changes are held back and written late. Here every change is already saved. Writing it once more puts it in the same `sessionStorage`, which no new tab reads and which goes when the tab closes.',
      flow: {
        label: 'An extra save goes into the same per-tab store, which the next tab does not see',
        w: 24,
        h: 10,
        nodes: [shopper, first, second, store],
        hops: [
          { from: 'first', to: 'store', label: 'save again', kind: 'data', note: 'As the tab closes, the basket is written once more to the same place.', tag: { store: 'tab 1 only' } },
          { at: 'first', note: 'The tab closes, and its session store is cleared with it.', tag: { first: 'closed', store: 'cleared' } },
          { from: 'shop', to: 'second', label: 'next day', note: 'The shopper comes back in a new tab.' },
          { from: 'store', to: 'second', label: 'nothing', kind: 'error', note: 'There is no basket to read.', set: { second: 'hot' }, tag: { second: 'empty basket' } },
        ],
      },
    },
    {
      id: 'app-store',
      text: 'Keep the basket in a shared app store',
      correct: false,
      why: 'A shared store lets all parts of one page see the same basket, so the header and the checkout agree. It lives in that page’s memory. Another tab runs its own copy of the app, and closing the tab throws the memory away.',
      flow: {
        label: 'Each tab has its own app store in memory, so the second tab starts with nothing',
        w: 24,
        h: 10,
        nodes: [shopper, first, second, store],
        hops: [
          { from: 'shop', to: 'first', label: 'add 3 items', note: 'The basket now sits in the app’s shared state.', tag: { first: '3 in memory' } },
          { from: 'shop', to: 'second', label: 'new tab', note: 'The new tab loads the app from the start.' },
          { at: 'second', note: 'Its app store is brand new and empty. The two tabs share no memory.', set: { second: 'hot' }, tag: { second: 'empty basket' } },
        ],
      },
    },
    {
      id: 'local-storage',
      text: 'Keep the basket in `localStorage` instead',
      correct: true,
      why: '`localStorage` is shared by all tabs of the same origin and stays after they close. Store the list with `JSON.stringify` and read it with `JSON.parse`. It stays on this browser only, so another device shows an empty basket, and clearing site data or a private window can still lose it.',
      flow: {
        label: 'Both tabs read and write one store for the whole site, so the second tab finds the basket',
        w: 24,
        h: 10,
        nodes: [shopper, first, { ...second, tone: 'hot' }, store],
        hops: [
          { from: 'shop', to: 'first', label: 'add 3 items', note: 'The shopper fills the basket.', tag: { first: '3 items' } },
          { from: 'first', to: 'store', label: 'save', kind: 'data', note: 'It is written to the store that the whole shop shares in this browser.', tag: { store: 'kept' } },
          { from: 'shop', to: 'second', label: 'new tab', note: 'The shopper opens the shop again.' },
          { from: 'second', to: 'store', label: 'read basket', note: 'The new tab looks in the same place.' },
          { from: 'store', to: 'second', label: '3 items', kind: 'response', note: 'The basket is there, and would be tomorrow too.', set: { second: 'good' }, tag: { second: '3 items' } },
        ],
      },
    },
  ],
  explainSimply:
    'A note stuck to one desk is seen only by the person at that desk, and it is thrown away when the desk is cleared. A note on the office noticeboard is there for every desk, and still there tomorrow.',
  costs:
    'The basket now lingers on shared computers until something removes it. Two open tabs can overwrite each other’s changes unless they listen for the `storage` event, and saved items may be out of date, so check prices and stock on the server.',
  lesson: { track: 'frontend', slug: 'web-storage' },
  bottleneck: 'second',
};
