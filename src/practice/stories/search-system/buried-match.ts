import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };

export const buriedMatch: Scenario = {
  id: 'buried-match',
  title: 'The travel mug is on page 7',
  situation:
    'A search for “travel mug” lists every product with either word, newest first: “mug” is in 400 products and “travel” in only 12. The shop’s travel mug, the one product with both words, sells little, says each word once, and sits on page 7. More than a hundred ordinary mug texts say “mug” at least three times, and some say it nine times.',
  question: 'How should the matches be ordered?',
  problem: {
    label: 'Newest first puts hundreds of ordinary mugs above the one travel mug',
    w: 24,
    h: 10,
    nodes: [shopper, box, api, engine],
    hops: [
      { from: 'shop', to: 'box', label: 'travel mug', note: 'A shopper wants a mug to take on the train.' },
      { from: 'box', to: 'api', label: 'search', note: 'The API asks the engine for products with either word.' },
      { from: 'api', to: 'engine', label: 'travel OR mug', note: 'Any one word is enough to match.' },
      { at: 'engine', note: 'The matches are sorted by date added. How well they match plays no part.', set: { engine: 'hot' }, tag: { engine: 'newest first' } },
      { from: 'engine', to: 'api', label: 'new mugs first', kind: 'response', note: 'Page 1 is full of recently added ordinary mugs. The travel mug is on page 7.' },
    ],
  },
  options: [
    {
      id: 'best-sellers',
      text: 'Put the best-selling products at the top of the list of matches',
      correct: false,
      why: 'Sales are a good tie-breaker when many products match equally well, and for a plain search for “mug” this can be right. Here the travel mug sells little, while ordinary mugs sell more. It would stay far down the list.',
      flow: {
        label: 'Sorting by sales puts popular ordinary mugs above the slow-selling travel mug',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'travel mug', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'sort by sales', note: 'The matches stay the same and only their order changes.' },
          { at: 'engine', note: 'Popular ordinary mugs rise to the top. The search words play no part.', tag: { engine: 'sales first' } },
          { from: 'engine', to: 'api', label: 'popular mugs', kind: 'response', note: 'The travel mug is still buried.' },
        ],
      },
    },
    {
      id: 'rare-words',
      text: 'Score every match, and let a word that few products have count more',
      correct: true,
      why: 'BM25, the usual formula in search engines, does this: “travel” is in 12 products, so it says more about the wish than “mug”, which is in 400. The travel mug collects points for both words and moves near the top. If two texts are about equally long, one that says “mug” nine times gets less than double the points of one that says it once, because repeats count for less and less.',
      flow: {
        label: 'Each match gets a score in which the rare word travel counts more than mug',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'travel mug', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'sort by score', note: 'The engine is asked for the best matches, not the newest.' },
          { at: 'engine', note: '“travel” is in fewer products than “mug”, so it adds more points.', tag: { engine: 'rare counts more' } },
          { at: 'engine', note: 'The travel mug has both words, so it adds both amounts together.', tag: { engine: 'both words' } },
          { from: 'engine', to: 'api', label: 'best matches first', kind: 'response', note: 'The travel mug is now near the top. Among texts of similar length, only another travel product could score higher.', set: { engine: 'good' } },
        ],
      },
    },
    {
      id: 'count-words',
      text: 'Order them by how many times the search words appear in each text',
      correct: false,
      why: 'Counting words is a simple first try, and a text that mentions a word twice is often more about it. But a raw count lets repetition win: a text that says “mug” nine times scores 9, and the travel mug scores 2. It also treats “mug” and “travel” as equally telling.',
      flow: {
        label: 'A raw count lets a mug that repeats its name beat the travel mug',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'travel mug', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'sort by count', note: 'Each product gets one point for every time a search word appears.' },
          { at: 'engine', note: 'A mug text that says “mug” nine times gets 9 points. The travel mug gets 2.', tag: { engine: '9 beats 2' } },
          { from: 'engine', to: 'api', label: 'wordy mugs first', kind: 'response', note: 'Texts that repeat themselves fill page 1.' },
        ],
      },
    },
  ],
  explainSimply:
    'You ask a friend to find “the man with a hat and a parrot” in a crowd. Many people wear hats and few carry parrots, so the parrot is the better clue.',
  costs:
    'The order is now a calculation, so it is harder to explain why one product is above another, and it still ignores what sells or is in stock. If you search with Postgres alone, note that its built-in `ts_rank` does not weigh rare words.',
  lesson: { track: 'ai', slug: 'vdb-hybrid-search' },
  bottleneck: 'engine',
};
