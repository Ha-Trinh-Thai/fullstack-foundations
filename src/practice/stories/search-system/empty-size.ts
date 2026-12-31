import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };

export const emptySize: Scenario = {
  id: 'empty-size',
  title: 'One pair of red shoes in size 47',
  situation:
    'A shopper searches “red shoes” and ticks size 47: one product appears, although 60 of the 900 red shoes come in that size. The engine returns its 20 best matches for “red shoes”, and the API then removes those without size 47. The shop wants a full page of 20.',
  question: 'How do you fill the page with shoes in size 47?',
  problem: {
    label: 'The engine picks twenty red shoes and the API then removes nineteen that lack size 47',
    w: 24,
    h: 10,
    nodes: [box, api, engine],
    hops: [
      { from: 'box', to: 'api', label: 'red shoes, 47', note: 'The shopper asks for a colour, a thing and a size.' },
      { from: 'api', to: 'engine', label: 'top 20', note: 'Only the words are sent. The size stays in the API.' },
      { from: 'engine', to: 'api', label: '20 red shoes', kind: 'response', note: 'They are the best 20 of 900, chosen without looking at sizes.', set: { engine: 'hot' }, tag: { engine: 'size unseen' } },
      { at: 'api', note: '19 of the 20 do not come in size 47 and are thrown away.', tag: { api: 'removes 19' } },
      { from: 'api', to: 'box', label: '1 product', kind: 'error', note: 'The other 59 pairs in size 47 were never fetched.' },
    ],
  },
  options: [
    {
      id: 'fetch-more',
      text: 'Fetch 100 matches instead of 20, then remove the wrong sizes',
      correct: false,
      why: 'Fetching extra is a cheap patch that works when most products pass the filter. Here only 60 in 900 do, so 100 matches hold about 7 of them, if sizes are spread evenly. A rare size can still give an empty page.',
      flow: {
        label: 'A hundred matches hold only about seven shoes in size 47',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'red shoes, 47', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'top 100', note: 'Five times as many matches are fetched.' },
          { from: 'engine', to: 'api', label: '100 red shoes', kind: 'response', note: 'They are still chosen without looking at sizes.' },
          { at: 'api', note: 'About 1 in 15 comes in size 47.', tag: { api: 'keeps about 7' } },
          { from: 'api', to: 'box', label: 'about 7', kind: 'error', note: 'Better than one, but most of the page is still empty.' },
        ],
      },
    },
    {
      id: 'inside-search',
      text: 'Send the size to the engine, so it picks 20 that have it',
      correct: true,
      why: 'The filter now runs before the limit: only products in size 47 can take one of the 20 places. Store each product’s sizes in the engine next to its text. The API still chooses which fields may be filtered, so shoppers cannot send conditions of their own.',
      flow: {
        label: 'The size is part of the search, so all twenty places go to shoes in size 47',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'red shoes, 47', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'top 20, size 47', note: 'The words and the size are sent together.' },
          { at: 'engine', note: 'Products without size 47 are left out before the best 20 are picked.', set: { engine: 'good' }, tag: { engine: 'filter, then 20' } },
          { from: 'engine', to: 'api', label: '20 of 60', kind: 'response', note: 'Every one comes in the shopper’s size.' },
          { from: 'api', to: 'box', label: '20 products', kind: 'response', note: 'The page is full, and the other 40 are on later pages.' },
        ],
      },
    },
    {
      id: 'show-all',
      text: 'Show all 20 matches and mark the ones that come in size 47',
      correct: false,
      why: 'Marking works when a shopper is only browsing and may change size or wait for stock. A shopper who ticked 47 wants shoes they can wear. They would see 19 they cannot, and 59 they can would stay hidden.',
      flow: {
        label: 'All twenty matches are shown, but only one of them comes in size 47',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'red shoes, 47', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'top 20', note: 'The engine is asked the same question as before.' },
          { from: 'engine', to: 'api', label: '20 red shoes', kind: 'response', note: 'The size still plays no part in the choice.' },
          { from: 'api', to: 'box', label: '1 marked of 20', kind: 'error', note: 'The page looks full, and 19 products are no use to this shopper.' },
        ],
      },
    },
  ],
  explainSimply:
    'You ask for the 20 nicest red shoes and then drop all that do not fit: hardly any are left. Say your size first, and you are shown 20 nice pairs that fit.',
  costs:
    'Sizes and stock now have to be copied into the engine and kept up to date. If the engine finds matches by meaning with an approximate index, a filter can still come back short when few products pass it, so test rare sizes and check its filtering settings.',
  lesson: { track: 'ai', slug: 'vdb-metadata-filtering' },
  bottleneck: 'engine',
};
