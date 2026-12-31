import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'ana', label: 'shopper', x: 0.5, y: 3, w: 4, kind: 'client' };
const address: FlowNode = { id: 'addr', label: 'address bar', sub: 'and history', x: 9, y: 3, w: 4.5, kind: 'plain' };
const list: FlowNode = { id: 'list', label: 'search part', sub: 'result list', x: 18.5, y: 3, w: 4.5, kind: 'client' };

export const oddBackButton: Scenario = {
  id: 'odd-back-button',
  title: 'The list that will not budge',
  situation:
    'A shopper filters the results to red, then presses Back, expecting the earlier list. The address loses `?colour=red`, but the list still shows only red items. The filter and result parts write to the address with `pushState`, and read it only when the page first loads.',
  question: 'What do you change so that the screen follows the address?',
  problem: {
    label: 'Back changes the address, but the list is not told and keeps showing red items',
    w: 24,
    h: 8,
    nodes: [shopper, address, list],
    hops: [
      { from: 'list', to: 'addr', label: 'add ?colour=red', kind: 'data', note: 'Filtering adds a history entry, and the part draws red items.', tag: { list: 'red only' } },
      { from: 'ana', to: 'addr', label: 'Back', note: 'The browser returns to the entry without the filter.' },
      { at: 'addr', note: 'The address changes. No new page is loaded.', tag: { addr: 'no filter' } },
      { at: 'list', note: 'The part read the address only once, at the start.', set: { list: 'hot' }, tag: { list: 'still red' } },
    ],
  },
  options: [
    {
      id: 'replace-entry',
      text: 'Replace the history entry instead of adding a new one',
      correct: false,
      why: '`replaceState` is right for small changes that should not count as a step, such as a sort order. Here shoppers expect Back to bring the earlier results. With no new entry, Back leaves the search page altogether.',
      flow: {
        label: 'No history entry is added, so Back leaves the search page',
        w: 24,
        h: 8,
        nodes: [shopper, address, { ...list, tone: 'hot' }],
        hops: [
          { from: 'list', to: 'addr', label: 'replace entry', kind: 'data', note: 'The filter now overwrites the current entry.', tag: { list: 'red only' } },
          { from: 'ana', to: 'addr', label: 'Back', note: 'The entry before it is an earlier page.' },
          { from: 'addr', to: 'ana', label: 'earlier page', kind: 'error', note: 'The shopper is thrown out of the results.', tag: { list: 'gone' } },
        ],
      },
    },
    {
      id: 'no-store',
      text: 'Tell the browser never to keep a stored copy of the page',
      correct: false,
      why: '`Cache-Control: no-store` matters for private pages that must not be kept. It applies when something is fetched. Going Back between entries added by `pushState` fetches nothing, so no header is consulted.',
      flow: {
        label: 'The page is not stored, but going Back inside it fetches nothing',
        w: 24,
        h: 8,
        nodes: [shopper, address, { ...list, tone: 'hot' }],
        hops: [
          { at: 'list', note: 'The page is now sent with `no-store`.', tag: { list: 'no-store' } },
          { from: 'ana', to: 'addr', label: 'Back', note: 'The same page stays open, with another address.' },
          { at: 'addr', note: 'Nothing is requested from the server.', tag: { addr: 'no filter' } },
          { at: 'list', note: 'The list stays as it was.', tag: { list: 'still red' } },
        ],
      },
    },
    {
      id: 'popstate',
      text: 'Have each part listen for `popstate` and draw again',
      correct: true,
      why: 'The browser fires `popstate` on Back and Forward. Each part that shows something from the address reads it again there, with the same code it uses on first load. `pushState` itself fires no event, so parts that must react to each other’s changes still need a message of their own.',
      flow: {
        label: 'The parts hear popstate, read the address again and show the matching list',
        w: 24,
        h: 8,
        nodes: [shopper, address, { ...list, tone: 'hot' }],
        hops: [
          { from: 'list', to: 'addr', label: 'add ?colour=red', kind: 'data', note: 'Filtering adds an entry, as before.' },
          { from: 'ana', to: 'addr', label: 'Back', note: 'The browser returns to the earlier entry.' },
          { from: 'addr', to: 'list', label: 'popstate', kind: 'event', note: 'This time the part is listening.' },
          { at: 'list', note: 'It reads the address and draws the unfiltered list.', set: { list: 'good' }, tag: { list: 'all colours' } },
        ],
      },
    },
  ],
  explainSimply:
    'A hotel clerk reads your room number once, when you arrive. You change rooms, and your post still goes to the old one. The clerk has to check again each time the board says something moved.',
  costs:
    'Every part that reads the address now needs a listener, and must remove it when the part goes away. Four teams also have to agree on what the parts of the address mean.',
  lesson: { track: 'frontend', slug: 'url-history' },
  bottleneck: 'list',
};
