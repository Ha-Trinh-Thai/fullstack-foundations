import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', sub: 'tag lists', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const helpers: FlowNode = { id: 'helpers', label: '4 servers', x: 19.2, y: 4, w: 4.5, h: 2, kind: 'worker' };

export const twoWords: Scenario = {
  id: 'two-words',
  title: '“cotton” plus “shirt” takes 8 seconds',
  situation:
    'For each tag, the API keeps in memory a list of product ids, sorted from low to high: 50,000 for “cotton” and 40,000 for “shirt”. To find products with both tags, its code compares every id in one list with every id in the other. That is 2 billion comparisons and takes about 8 seconds, and the page must show every match.',
  question: 'How do you find the products that have both tags?',
  problem: {
    label: 'The API compares every cotton id with every shirt id to find the products in both lists',
    w: 24,
    h: 10,
    nodes: [box, api],
    hops: [
      { from: 'box', to: 'api', label: 'cotton + shirt', note: 'A shopper picks two tags.' },
      { at: 'api', note: 'The first cotton id is compared with all 40,000 shirt ids.', tag: { api: '40,000 checks' } },
      { at: 'api', note: 'Then the next one, 50,000 times over. That is 2 billion comparisons.', set: { api: 'hot' }, tag: { api: '2 billion' } },
      { from: 'api', to: 'box', label: 'after 8 s', kind: 'error', note: 'The shopper waits, and so do other requests to this process.' },
    ],
  },
  options: [
    {
      id: 'first-thousand',
      text: 'Compare only the first 1,000 ids from each of the two lists',
      correct: false,
      why: 'A cap makes sense when a few examples are enough, such as a preview. The page must show every match, and a product far down either list is now lost, even though it has both tags.',
      flow: {
        label: 'Comparing only the first thousand ids is fast but misses most matching products',
        w: 24,
        h: 10,
        nodes: [box, { ...api, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'cotton + shirt', note: 'The same request arrives.' },
          { at: 'api', note: 'A million comparisons, so it is quick.', tag: { api: '1,000 each' } },
          { at: 'api', note: '49,000 cotton ids and 39,000 shirt ids were never looked at.', set: { api: 'down' }, tag: { api: 'matches lost' } },
          { from: 'api', to: 'box', label: 'few matches', kind: 'error', note: 'A fast page that leaves out products the shop sells.' },
        ],
      },
    },
    {
      id: 'side-by-side',
      text: 'Step through both lists together, moving past the lower id',
      correct: true,
      why: 'Keep one position in each list. If the two ids are equal, keep it and move both on. If not, move the list with the lower id, because sorting means that id cannot appear later in the other one. No more than 90,000 steps are needed, and no match is missed.',
      flow: {
        label: 'One position in each sorted list moves forward until a list ends',
        w: 24,
        h: 10,
        nodes: [box, { ...api, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'cotton + shirt', note: 'The same request arrives.' },
          { at: 'api', note: 'It compares the two current ids. The lower one has no partner, so that list moves on.', tag: { api: 'two positions' } },
          { at: 'api', note: 'It stops when either list ends, after 90,000 steps at most.', set: { api: 'good' }, tag: { api: '90,000 steps' } },
          { from: 'api', to: 'box', label: 'all matches', kind: 'response', note: 'The full result, without the long wait.' },
        ],
      },
    },
    {
      id: 'four-servers',
      text: 'Split the comparing between four servers and join the results',
      correct: false,
      why: 'Splitting work helps when it is truly needed and can be divided. Here each server still does 500 million comparisons, so the shopper waits about 2 seconds at best, and one search now occupies four machines.',
      flow: {
        label: 'Four servers each do a quarter of two billion comparisons, which is still slow',
        w: 24,
        h: 10,
        nodes: [box, { ...api, tone: 'hot' }, helpers],
        hops: [
          { from: 'box', to: 'api', label: 'cotton + shirt', note: 'The same request arrives.' },
          { from: 'api', to: 'helpers', label: 'a quarter each', kind: 'data', note: 'The cotton list is cut into four parts, one per server.' },
          { at: 'helpers', note: 'Each compares 12,500 ids with 40,000.', tag: { helpers: '500 million each' } },
          { from: 'helpers', to: 'api', label: 'after 2 s', kind: 'response', note: 'Four machines are busy for one search, and it is still slow.' },
        ],
      },
    },
  ],
  explainSimply:
    'Two guest lists are in alphabetical order, and you want the names on both. Run one finger down each list, always moving the finger that is behind. You never go back.',
  costs:
    'It works only while both lists stay sorted, so every added product must go into its right place. The time still grows with the length of the lists, and if the tags live only in the database, it is better to let the database combine them.',
  lesson: { track: 'system-design', slug: 'search-indexes' },
  bottleneck: 'api',
};
