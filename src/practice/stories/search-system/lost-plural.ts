import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'products', x: 19.2, y: 7, w: 4.5, h: 2, kind: 'db' };

export const lostPlural: Scenario = {
  id: 'lost-plural',
  title: '“mugs” finds nothing',
  situation:
    'Since last week the new search engine shortens words in product texts before storing them, so “mugs” is stored as “mug”, and the whole index was rebuilt that way. The shopper’s words are looked up exactly as typed. A search for “mug” finds 400 products, but “mugs” finds none.',
  question: 'What do you change so that both searches find the mugs?',
  problem: {
    label: 'The engine stored the word mug, so a lookup for mugs finds no entry',
    w: 24,
    h: 10,
    nodes: [shopper, box, api, engine],
    hops: [
      { from: 'shop', to: 'box', label: 'mugs', note: 'A shopper wants to see the mugs.' },
      { from: 'box', to: 'api', label: 'search mugs', note: 'The API passes the text on.' },
      { from: 'api', to: 'engine', label: 'look up mugs', note: 'The word is looked up letter for letter.' },
      { at: 'engine', note: 'The stored word is “mug”. There is no entry called “mugs”.', set: { engine: 'hot' }, tag: { engine: 'no entry' } },
      { from: 'engine', to: 'api', label: '0 products', kind: 'error', note: 'The shopper is told there are no mugs, though the shop has 400.' },
    ],
  },
  options: [
    {
      id: 'same-rules',
      text: 'Treat the shopper’s words with the same rules as the product text',
      correct: true,
      why: 'Run the typed words through the very same steps as the product texts: lower-case, split, shorten. “mugs” then becomes “mug”, which is what the index holds. Most search engines can apply one set of rules to both sides, so configure that instead of writing a second copy; the index itself can stay as it is.',
      flow: {
        label: 'The typed word is shortened like the product texts, so it matches the stored word',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'search mugs', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'mugs', note: 'The engine gets the words as typed.' },
          { at: 'engine', note: 'Before the lookup, it shortens them with the rules used for product texts.', tag: { engine: 'mugs → mug' } },
          { from: 'engine', to: 'api', label: '400 products', kind: 'response', note: 'Both sides now use the same words, so “mug” and “mugs” find the same list.', set: { engine: 'good' } },
          { from: 'api', to: 'box', label: '400 mugs', kind: 'response', note: 'The shopper sees the mugs.' },
        ],
      },
    },
    {
      id: 'add-plural',
      text: 'Add the word “mugs” to the end of every mug’s description',
      correct: false,
      why: 'Adding words to a description does help when shoppers use a different name, such as “beaker”. But the indexer shortens the added “mugs” to “mug” like any other, so the index gains no new word. The search for “mugs” still looks up an entry that does not exist.',
      flow: {
        label: 'The added word mugs is shortened to mug, so the lookup for mugs still fails',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'engine', label: 'new texts', kind: 'data', note: 'All the mug descriptions now end in “mugs”, and they are indexed again.' },
          { at: 'engine', note: 'The added word is shortened on the way in, as every word is.', tag: { engine: 'stored: mug' } },
          { from: 'api', to: 'engine', label: 'look up mugs', note: 'The shopper’s word is still used as typed.' },
          { from: 'engine', to: 'api', label: '0 products', kind: 'error', note: 'Nothing has changed for the shopper.' },
        ],
      },
    },
    {
      id: 'nightly-rebuild',
      text: 'Rebuild the whole search index every night from the product table',
      correct: false,
      why: 'A rebuild repairs an index that has missed changes or was built with old rules. This one is up to date and was already rebuilt with the new rules. Building it again from the same texts gives the same words.',
      flow: {
        label: 'A nightly rebuild applies the same rules to the same texts and produces the same index',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }, db],
        hops: [
          { from: 'db', to: 'engine', label: 'all products', kind: 'data', note: 'At night every product is sent to the engine again.' },
          { at: 'engine', note: 'Same texts and same rules, so the stored words are the same.', tag: { engine: 'stored: mug' } },
          { from: 'api', to: 'engine', label: 'look up mugs', note: 'Next morning a shopper searches again.' },
          { from: 'engine', to: 'api', label: '0 products', kind: 'error', note: 'Still nothing.' },
        ],
      },
    },
  ],
  explainSimply:
    'A library files every book under the singular: “dog”, never “dogs”. If you ask the computer for “dogs” and it does not change your word too, it finds no shelf.',
  costs:
    'This fix needs no rebuild, but any later change to the rules does. Shortening words can also lump together words that a shopper means differently, and it does nothing for two different names for one thing, such as “mug” and “beaker”.',
  lesson: { track: 'system-design', slug: 'search-indexes' },
  bottleneck: 'engine',
};
