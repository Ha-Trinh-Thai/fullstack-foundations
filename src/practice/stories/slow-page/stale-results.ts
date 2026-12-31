import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'searching', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const script: FlowNode = { id: 'script', label: 'script', sub: 'search box', x: 9, y: 3, w: 4.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', sub: 'GET /search', x: 19, y: 3, w: 4.4, h: 2, kind: 'server' };
const screen: FlowNode = { id: 'screen', label: 'screen', sub: 'result list', x: 9, y: 8, w: 4.4, h: 2, kind: 'client' };

export const staleResults: Scenario = {
  id: 'stale-results',
  title: 'The results do not match the search box',
  situation:
    'The search box sends a request whenever the shopper pauses for 0.1 seconds. Sometimes the box says “shoes” but the list shows shirts and shampoo. The API log shows that a short search such as “sh” can take 1.5 seconds, while “shoes” takes 0.2.',
  question: 'How do you make sure the list matches what the shopper typed last?',
  problem: {
    label: 'The answer for “sh” arrives after the answer for “shoes” and replaces it on screen',
    w: 24,
    h: 10.5,
    nodes: [shopper, script, api, screen],
    hops: [
      { from: 'script', to: 'api', label: 'search "sh"', note: 'The shopper pauses after two letters, so the first search is sent.', tag: { shop: 'typed "sh"' } },
      { from: 'script', to: 'api', label: 'search "shoes"', note: 'They finish the word, and a second search is sent while the first is still running.', tag: { shop: 'typed "shoes"' } },
      { from: 'api', to: 'script', label: 'shoes', kind: 'response', note: 'The second answer is quick and comes back first.' },
      { from: 'script', to: 'screen', label: 'show shoes', kind: 'data', note: 'The list is correct, for now.', tag: { screen: 'shoes' } },
      { from: 'api', to: 'script', label: '"sh" results', kind: 'response', note: 'The older, slower answer lands last. The script does not know it is out of date.' },
      { from: 'script', to: 'screen', label: 'show "sh"', kind: 'error', note: 'It overwrites the list the shopper wanted.', set: { screen: 'hot' }, tag: { screen: 'wrong results' } },
    ],
  },
  options: [
    {
      id: 'wait-longer',
      text: 'Wait 0.6 seconds after typing before each search',
      correct: false,
      why: 'A longer pause sends fewer searches and eases the load on the API. It makes the mix-up rarer, not impossible: someone who stops at “sh” for 0.6 seconds and then quickly finishes the word can still have two searches running. Every shopper also waits longer for results.',
      flow: {
        label: 'With a longer wait, a shopper who pauses at “sh” still gets the old results last',
        w: 24,
        h: 10.5,
        nodes: [shopper, script, api, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: 'search "sh"', note: 'The shopper stops to think for longer than 0.6 seconds, so “sh” is still sent.', tag: { shop: 'typed "sh"' } },
          { from: 'script', to: 'api', label: 'search "shoes"', note: 'They finish the word, and the second search follows.', tag: { shop: 'typed "shoes"' } },
          { from: 'api', to: 'script', label: 'shoes', kind: 'response', note: 'The quick answer still arrives first.' },
          { from: 'api', to: 'script', label: '"sh" results', kind: 'response', note: 'The slow one still arrives last.' },
          { from: 'script', to: 'screen', label: 'show "sh"', kind: 'error', note: 'The list is wrong again.', tag: { screen: 'wrong results' } },
        ],
      },
    },
    {
      id: 'cancel-older',
      text: 'Cancel the older request before sending a new one',
      correct: true,
      why: 'Keep an `AbortController` for the search in progress, pass its signal to `fetch`, and call `abort()` on it before you start the next. If the old request is still running, its promise rejects, so its results are never shown. Catch that `AbortError` and ignore it, or shoppers see an error message for a search they replaced.',
      flow: {
        label: 'The script cancels the “sh” search when “shoes” starts, so only the newest results are shown',
        w: 24,
        h: 10.5,
        nodes: [shopper, script, api, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: 'search "sh"', note: 'The first search is sent with a way to cancel it.', tag: { shop: 'typed "sh"' } },
          { at: 'script', note: 'The shopper types more, so the script cancels the “sh” request. Its answer will be ignored.', tag: { shop: 'typed "shoes"', script: 'cancelled "sh"' } },
          { from: 'script', to: 'api', label: 'search "shoes"', note: 'Only the new search is still wanted.' },
          { from: 'api', to: 'script', label: 'shoes', kind: 'response', note: 'Its answer is the only one the script accepts.' },
          { from: 'script', to: 'screen', label: 'show shoes', kind: 'data', note: 'The list matches the box and stays that way.', set: { screen: 'good' }, tag: { screen: 'shoes' } },
        ],
      },
    },
    {
      id: 'cache',
      text: 'Keep every search result in a cache',
      correct: false,
      why: 'A cache makes repeated searches instant and spares the API. The first time, both requests still run and the slower one still wins. A cached “shoes” shown at once can even be overwritten by an older search that is still on its way. Showing only the entry that matches the box would fix it, but that check is the cure, not the cache.',
      flow: {
        label: 'Cached results appear at once, then an older slow answer overwrites them',
        w: 24,
        h: 10.5,
        nodes: [shopper, script, api, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'api', label: 'search "sh"', note: '“sh” is not in the cache yet, so it goes to the API.', tag: { shop: 'typed "sh"' } },
          { at: 'script', note: 'The shopper finishes “shoes”, which was searched earlier and is in the cache.', tag: { shop: 'typed "shoes"', script: 'cache hit' } },
          { from: 'script', to: 'screen', label: 'show shoes', kind: 'data', note: 'The right list appears at once.', tag: { screen: 'shoes' } },
          { from: 'api', to: 'script', label: '"sh" results', kind: 'response', note: 'Then the old search finishes. Nothing tells the script to ignore it.' },
          { from: 'script', to: 'screen', label: 'show "sh"', kind: 'error', note: 'The right list is replaced by the wrong one.', tag: { screen: 'wrong results' } },
        ],
      },
    },
  ],
  explainSimply:
    'You ask a friend to fetch a shirt, then change your mind and ask for shoes. If they are slow with the shirt, you might be handed it after the shoes. So tell them to forget the shirt before you ask again.',
  costs:
    'Your code must track the search in progress and tell a cancelled request apart from a real failure. Cancelling in the browser may not stop the API’s work on the old search.',
  lesson: { track: 'frontend', slug: 'fetch-cors' },
  bottleneck: 'screen',
};
