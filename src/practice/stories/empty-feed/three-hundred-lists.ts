import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'reader', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 9.5, y: 3, w: 4, h: 2, kind: 'server' };
const lists: FlowNode = { id: 'lists', label: 'topic lists', sub: 'newest first', x: 19, y: 3, w: 4.5, h: 2, kind: 'db' };
const nodes = [reader, api, lists];

export const threeHundredLists: Scenario = {
  id: 'three-hundred-lists',
  title: 'Sixty thousand posts for one screen',
  situation:
    'A new page shows one reader the latest 20 posts from the 300 topics she follows, and the feed store keeps a list of 200 posts per topic, already newest first, so readers can scroll back. The API fetches all 300 lists, joins them into 60,000 posts and sorts the lot. The page takes 900 ms, nearly all of it spent fetching and sorting, and the target is under 100 ms.',
  question: 'How do you build the first screen with far less work?',
  problem: {
    label: 'The API fetches and sorts 60,000 posts to show 20 of them',
    w: 24,
    h: 8,
    nodes,
    hops: [
      { from: 'reader', to: 'api', label: 'open topics', note: 'She opens the page for her topics.' },
      { from: 'api', to: 'lists', label: 'get 300 lists', kind: 'data', note: 'Every list is asked for in full.' },
      { from: 'lists', to: 'api', label: '60,000 posts', kind: 'response', note: '300 lists of 200 posts each arrive.' },
      { at: 'api', note: 'All of them are sorted, and all but 20 are thrown away.', set: { api: 'hot' }, tag: { api: 'sorting 60,000' } },
      { from: 'api', to: 'reader', label: 'after 900 ms', kind: 'error', note: 'The page is nine times over its target.' },
    ],
  },
  options: [
    {
      id: 'faster-machine',
      text: 'Move the API to a server with processors twice as fast',
      correct: false,
      why: 'Faster processors help any work that is truly needed, and they might halve this time. About 450 ms is still far over 100 ms. The API would still fetch and sort 60,000 posts to show 20, and the work grows with every topic she adds.',
      flow: {
        label: 'A faster server does the same work and is still over the target',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { at: 'api', note: 'The API now runs on a faster machine.', tag: { api: '2x faster' } },
          { from: 'api', to: 'lists', label: 'get 300 lists', kind: 'data', note: 'It asks for just as much as before.' },
          { from: 'lists', to: 'api', label: '60,000 posts', kind: 'response', note: 'The same pile arrives.' },
          { from: 'api', to: 'reader', label: 'about 450 ms', kind: 'error', note: 'Better, but not close enough.', set: { api: 'hot' }, tag: { reader: 'still slow' } },
        ],
      },
    },
    {
      id: 'shorter-lists',
      text: 'Keep only the latest 50 posts in each of the 300 lists',
      correct: false,
      why: 'Shorter lists save memory and cut the work to a quarter. That is still 15,000 posts, roughly 225 ms, for a screen of 20. Readers can also no longer scroll as far back in a topic.',
      flow: {
        label: 'Shorter lists still mean 15,000 posts to sort, and history is lost',
        w: 24,
        h: 8,
        nodes: [reader, api, { ...lists, sub: '50 per topic' }],
        hops: [
          { at: 'lists', note: 'Three quarters of every list is dropped.', tag: { lists: 'less history' } },
          { from: 'api', to: 'lists', label: 'get 300 lists', kind: 'data', note: 'Each list is still asked for in full.' },
          { from: 'lists', to: 'api', label: '15,000 posts', kind: 'response', note: '300 lists of 50 posts each.' },
          { from: 'api', to: 'reader', label: 'about 225 ms', kind: 'error', note: 'More than twice the target.', set: { api: 'hot' } },
        ],
      },
    },
    {
      id: 'heap-merge',
      text: 'Use a heap to pick the newest from the tops of lists',
      correct: true,
      why: 'Fetch the first post of each list in one request and put those 300 in a heap ordered by newest. Take the newest out, fetch the next post from that same list into the heap, and stop at 20. You read about 320 posts instead of 60,000, because no list can offer anything newer than its top.',
      flow: {
        label: 'A heap holds the next post of each list, and only 20 are taken out',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { from: 'api', to: 'lists', label: 'top of each list', kind: 'data', note: 'One request brings back 300 posts, the newest of every topic.' },
          { at: 'api', note: 'They go into a heap, which always has the newest one ready.', tag: { api: 'heap of 300' } },
          { from: 'api', to: 'lists', label: 'next from one', kind: 'data', note: 'After taking a post out, only its list is asked for another.' },
          { at: 'api', note: 'It stops after 20, having read about 320 posts.', set: { api: 'good' }, tag: { api: '20 picked' } },
          { from: 'api', to: 'reader', label: '20 posts', kind: 'response', note: 'The rest of every list was never touched.', set: { reader: 'good' }, tag: { reader: 'on screen' } },
        ],
      },
    },
  ],
  explainSimply:
    'There are 300 piles of letters, each with the latest on top, and you want the 20 latest of all. You need not sort every letter: look only at the top ones, take the latest, and look at what was under it.',
  costs:
    'The code is longer than one sort, and it only works while every list is kept in order. The extra posts are fetched one at a time, up to 19 more short requests, so fetch a few per list if those add up. The first request still grows with the number of topics, and page two must ask each list for posts older than the last one shown, not start from the tops again.',
  lesson: { track: 'generic-cs', slug: 'priority-queues' },
  bottleneck: 'api',
};
