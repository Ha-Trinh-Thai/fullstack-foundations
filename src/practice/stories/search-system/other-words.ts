import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };
const model: FlowNode = { id: 'model', label: 'embedding model', x: 5.8, y: 0.3, w: 5, h: 2, kind: 'external' };

export const otherWords: Scenario = {
  id: 'other-words',
  title: '“keep coffee hot” shows no flasks',
  situation:
    'A search for “keep coffee hot” shows coffee beans and hot plates, but none of the eleven thermos flasks. The flask pages say “vacuum insulated, drinks stay warm for 12 hours”, and none of them uses the word “keep”, “coffee” or “hot” anywhere. Shoppers more and more describe what they want to do instead of naming a product.',
  question: 'How can a search like this reach the flasks?',
  problem: {
    label: 'The flask pages share no word with the search, so the engine returns other products',
    w: 24,
    h: 10,
    nodes: [box, api, engine],
    hops: [
      { from: 'box', to: 'api', label: 'keep coffee hot', note: 'A shopper describes a need and names no product.' },
      { from: 'api', to: 'engine', label: 'look up 3 words', note: 'The engine finds products that contain any of them.' },
      { at: 'engine', note: 'The flask pages contain none of the three words, so they cannot match.', set: { engine: 'hot' }, tag: { engine: 'no shared word' } },
      { from: 'engine', to: 'api', label: 'beans, plates', kind: 'error', note: 'Only products that happen to use those words come back.' },
    ],
  },
  options: [
    {
      id: 'meaning',
      text: 'Also match by meaning, using embeddings of the texts',
      correct: true,
      why: 'An embedding model turns a text into a list of numbers, and texts that say similar things get lists that are close, even with no word in common. Embed every product once, embed each search, and fetch the nearest products. Keep the word search beside it, because exact names and codes are where embeddings are weak.',
      flow: {
        label: 'The search is turned into numbers and the engine returns the products whose numbers are closest',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }, model],
        hops: [
          { from: 'box', to: 'api', label: 'keep coffee hot', note: 'The same search arrives. Every product text was embedded and stored beforehand.' },
          { from: 'api', to: 'model', label: 'embed search', note: 'The same model that embedded the products turns the search into numbers.' },
          { from: 'model', to: 'api', label: 'numbers', kind: 'response', note: 'They stand for what the whole phrase is about.' },
          { from: 'api', to: 'engine', label: 'nearest?', kind: 'data', note: 'The engine compares them with the stored product numbers.', set: { engine: 'good' }, tag: { engine: 'close in meaning' } },
          { from: 'engine', to: 'api', label: 'flasks too', kind: 'response', note: 'With a suitable model, the flasks now rank among the closest. Test that on real searches.' },
        ],
      },
    },
    {
      id: 'more-typos',
      text: 'Allow two wrong letters in each word that is typed',
      correct: false,
      why: 'Allowing changed letters rescues typing mistakes such as “termos”. Here every word is spelt correctly. Two changes turn “hot” into “pot”, “not” and even “for”, so a flask page could match by accident, buried among a great many unrelated products.',
      flow: {
        label: 'Allowing two changed letters matches look-alike words and buries the flasks among unrelated products',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'keep coffee hot', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'allow 2 changes', note: 'Each word may now differ by two letters.' },
          { at: 'engine', note: '“hot” now also matches “pot”, “not” and “for”, words found on pages of every kind.', tag: { engine: 'look-alikes' } },
          { from: 'engine', to: 'api', label: 'hats, pots', kind: 'error', note: 'More results, and worse ones.' },
        ],
      },
    },
    {
      id: 'long-text',
      text: 'Search the full long descriptions as well as the names',
      correct: false,
      why: 'Searching more of each page helps when the wanted word is only in the long text, and names alone miss it. Here the flask pages do not use any of the three words anywhere, so there is nothing more to find in them.',
      flow: {
        label: 'Searching the long descriptions finds more products but none of the flasks',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'keep coffee hot', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'all page text', note: 'Names, summaries and long descriptions are all searched.' },
          { at: 'engine', note: 'The flask pages still contain none of the words.', tag: { engine: 'no shared word' } },
          { from: 'engine', to: 'api', label: 'even more beans', kind: 'error', note: 'Longer texts mention coffee in passing, so more unrelated products match.' },
        ],
      },
    },
  ],
  explainSimply:
    'Ask a shop assistant for “something to keep coffee hot” and they walk to the flasks. No label says those words. The assistant goes by what you mean.',
  costs:
    'Every product must be embedded again when its text changes, and each search now waits for a model. The nearest products always come back, even when none is any good, and combining them with the word search takes tuning and a list of test searches.',
  lesson: { track: 'ai', slug: 'vdb-embeddings' },
  bottleneck: 'engine',
};
