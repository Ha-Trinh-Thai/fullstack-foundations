import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shopper', label: 'shopper', x: 0.3, y: 3, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', sub: 'pair finder', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'server' };
const prices: FlowNode = { id: 'prices', label: 'price list', sub: '200,000, sorted', x: 19, y: 3, w: 4.4, h: 2, kind: 'plain' };

export const giftCardPair: Scenario = {
  id: 'gift-card-pair',
  title: 'Spend the whole gift card',
  situation:
    'A shopper asks for two different items whose prices add up to exactly the value of a gift card, and the API has all 200,000 prices in memory, in whole cents and sorted from cheapest to dearest. It tries every pair until one fits, and when none does, it takes over 3 minutes to say so. The prices are spread evenly, and this card is worth about as much as the dearest item.',
  question: 'How should the API look for the pair?',
  problem: {
    label: 'The API tries every pair of prices before it can say there is none',
    w: 24,
    h: 10.5,
    nodes: [shopper, api, prices],
    hops: [
      { from: 'shopper', to: 'api', label: 'card value', note: 'The shopper wants to use up the card exactly.' },
      { from: 'api', to: 'prices', label: 'first + each', note: 'It adds the first price to every later one, then does the same for the second.' },
      { at: 'api', note: 'For 200,000 prices that is about 20 billion pairs.', set: { api: 'hot' }, tag: { api: '20B pairs' } },
      { from: 'api', to: 'shopper', label: 'after 3 min', kind: 'error', note: 'The shopper has left long before.' },
    ],
  },
  options: [
    {
      id: 'dearest-only',
      text: 'Pair only the dearest item with each other one',
      correct: false,
      why: 'This takes only 199,999 sums, and suits a shopper who insists on the dearest item. Every pair without that item is never tried. The API can answer “none” when a pair exists.',
      flow: {
        label: 'Trying only pairs with the dearest item is fast but misses most pairs',
        w: 24,
        h: 10.5,
        nodes: [shopper, { ...api, tone: 'hot' }, prices],
        hops: [
          { from: 'api', to: 'prices', label: 'dearest + each', note: 'Only one of the two items is ever varied.' },
          { at: 'api', note: 'All pairs made of two other items are skipped.', tag: { api: 'pairs skipped' } },
          { from: 'api', to: 'shopper', label: '“none”', kind: 'error', note: 'A pair of mid-priced items would have fitted.', tag: { shopper: 'wrong answer' } },
        ],
      },
    },
    {
      id: 'both-ends',
      text: 'Move in from both ends of the price list',
      correct: true,
      why: 'Start with the cheapest and the dearest. If the sum is too big, the dearest cannot pair with anything, so drop it; if too small, drop the cheapest. Each sum removes one price for good, so there are at most 199,999 sums and nothing is missed.',
      flow: {
        label: 'Two pointers walk inward from the cheapest and dearest price until the sum fits or they meet',
        w: 24,
        h: 10.5,
        nodes: [shopper, { ...api, tone: 'hot' }, prices],
        hops: [
          { from: 'api', to: 'prices', label: 'first + last', note: 'One pointer sits on each end of the list.' },
          { at: 'api', note: 'Sum too big: even the cheapest partner is too much for the dearest, so move left.', tag: { api: 'drop one price' } },
          { at: 'api', note: 'Sum too small: move the cheap pointer up instead.', tag: { api: 'drop one price' } },
          { from: 'api', to: 'shopper', label: 'pair or “none”', kind: 'response', note: 'It stops when the sum fits or the pointers meet.', set: { api: 'good' }, tag: { api: 'few ms' } },
        ],
      },
    },
    {
      id: 'break-early',
      text: 'Stop each inner loop once the sum is too big',
      correct: false,
      why: 'This is a sound shortcut on a sorted list and misses nothing. It saves most for small cards. This card is worth about as much as the dearest item, so half of all pairs are left: some 10 billion sums, well over a minute.',
      flow: {
        label: 'Ending each inner loop early saves work but leaves billions of sums',
        w: 24,
        h: 10.5,
        nodes: [shopper, { ...api, tone: 'hot' }, prices],
        hops: [
          { from: 'api', to: 'prices', label: 'first + each', note: 'Each pass now ends when the sum goes over the card value.' },
          { at: 'api', note: 'About half of all pairs still add up to less than this card.', tag: { api: '10B sums' } },
          { from: 'api', to: 'shopper', label: 'over 1 min', kind: 'error', note: 'Still far too long to wait on a page.' },
        ],
      },
    },
  ],
  explainSimply:
    'Line people up from shortest to tallest to find two whose heights add up to a target. If the shortest and tallest together are too much, the tallest can leave the line; if too little, the shortest can.',
  costs:
    'It only works on a sorted list, so new or changed prices must be put in their right place. It finds one pair, not all of them, and for three items it has to be run again for every possible first item, which is slow on a list this long.',
  lesson: { track: 'generic-cs', slug: 'two-pointers' },
  bottleneck: 'api',
};
