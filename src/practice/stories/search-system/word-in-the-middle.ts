import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '1M product texts', x: 19.2, y: 7, w: 4.5, h: 2, kind: 'db' };

export const wordInTheMiddle: Scenario = {
  id: 'word-in-the-middle',
  title: 'Searching for “mug” takes 2 seconds',
  situation:
    'The shop finds products with `WHERE description LIKE \'%mug%\'` over 1 million product texts, and each search takes about 2 seconds. Postgres is at full CPU while the API is nearly idle. The log shows that 9 in 10 searches are for a text that nobody else typed that day.',
  question: 'How do you make these searches fast?',
  problem: {
    label: 'Each search makes Postgres read all one million product texts to find the ones that mention a mug',
    w: 24,
    h: 10,
    nodes: [shopper, box, api, db],
    hops: [
      { from: 'shop', to: 'box', label: 'mug', note: 'A shopper looks for a mug. The word can be anywhere in a product’s text.' },
      { from: 'box', to: 'api', label: 'search mug', note: 'The API gets the search.' },
      { from: 'api', to: 'db', label: "LIKE '%mug%'", note: 'The `%` on both sides means the match may start anywhere in the text.' },
      { at: 'db', note: 'Postgres reads all 1 million texts, one after another.', set: { db: 'hot' }, tag: { db: 'reads everything' } },
      { from: 'db', to: 'api', label: 'matches', kind: 'response', note: 'The matches come back after about 2 seconds. The next search does it all again.', tag: { db: '2 s' } },
    ],
  },
  options: [
    {
      id: 'word-index',
      text: 'Build an index of words, each with the products that contain it',
      correct: true,
      why: 'The texts are read once, ahead of time, and every word gets a list of its products. A search then opens the list for “mug” instead of reading a million texts. In Postgres this is full-text search with a GIN index. A trigram index would also serve the `LIKE`, but it matches letters, not words.',
      flow: {
        label: 'With a list of products for each word, Postgres reads only the list for mug',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'Postgres reads every text once and lists, for each word, the products that use it.', tag: { db: 'word lists' } },
          { from: 'box', to: 'api', label: 'search mug', note: 'The same search arrives.' },
          { from: 'api', to: 'db', label: 'word: mug', kind: 'data', note: 'The API now asks with a full-text query instead of `LIKE`.' },
          { from: 'db', to: 'api', label: 'matches', kind: 'response', note: 'Postgres opens one list. It does not read the other texts.', set: { db: 'good' }, tag: { db: 'one list' } },
          { from: 'api', to: 'box', label: 'results, fast', kind: 'response', note: 'The results appear without the long wait.' },
        ],
      },
    },
    {
      id: 'ordinary-index',
      text: 'Add an ordinary (B-tree) index on the column with product texts',
      correct: false,
      why: 'A B-tree index is a fine fix when you know how a value starts, because it keeps values sorted by their first letters. Here the word may be anywhere, so there is no place in that order to jump to. A trigram index (`pg_trgm`) can serve this `LIKE`, but that is a different kind of index.',
      flow: {
        label: 'The new index is sorted by first letters, so Postgres still reads every text',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build the index. It sorts the texts by how they begin.', tag: { db: 'new index' } },
          { from: 'box', to: 'api', label: 'search mug', note: 'The same search arrives.' },
          { from: 'api', to: 'db', label: "LIKE '%mug%'", note: 'A text that mentions a mug can begin with any letter.' },
          { at: 'db', note: 'The sorted order does not help, so Postgres reads every text as before.', tag: { db: 'index unused' } },
          { from: 'db', to: 'api', label: 'matches', kind: 'response', note: 'Still about 2 seconds.', tag: { db: '2 s' } },
        ],
      },
    },
    {
      id: 'cache-results',
      text: 'Keep the results of each search in a cache, ready for next time',
      correct: false,
      why: 'A cache helps when the same searches come back, and it would spare Postgres those repeats. Here 9 in 10 searches are new that day, so at most about 1 in 10 could be served from it. All the others still read every text.',
      flow: {
        label: 'Most searches are new, so they miss the cache and still read every text',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'search blue mug', note: 'Nobody has typed this text today.' },
          { at: 'api', note: 'The cache has no answer for it.', tag: { api: 'cache miss' } },
          { from: 'api', to: 'db', label: 'LIKE search', note: 'So the search goes to Postgres after all.' },
          { at: 'db', note: 'It reads all 1 million texts again.', tag: { db: 'reads everything' } },
          { from: 'db', to: 'api', label: 'matches', kind: 'response', note: 'The answer is saved, but it will rarely be asked for again.', tag: { db: '2 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'To find every page of a cookbook that mentions garlic, you could read the whole book each time. Or you use the list at the back, where “garlic” already has its page numbers.',
  costs:
    'The word lists are a second copy of your text: they take disk space, and every new or changed product has to update them. They match whole words, so a few letters from the middle of a word no longer find anything, and other forms of a word need extra care.',
  lesson: { track: 'system-design', slug: 'search-indexes' },
  bottleneck: 'db',
};
