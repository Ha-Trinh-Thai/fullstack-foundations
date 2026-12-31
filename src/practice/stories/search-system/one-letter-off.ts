import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };

export const oneLetterOff: Scenario = {
  id: 'one-letter-off',
  title: '“termos” finds nothing',
  situation:
    'A shopper types “termos” and sees no results, although the shop sells eleven thermos flasks. Last month’s search log holds 1,900 different misspellings, and 7 in 10 of them were typed only once.',
  question: 'What do you do so that a misspelled search still finds the product?',
  problem: {
    label: 'The misspelled word termos has no entry in the index, so the shopper gets no results',
    w: 24,
    h: 10,
    nodes: [shopper, box, api, engine],
    hops: [
      { from: 'shop', to: 'box', label: 'termos', note: 'The shopper wants a thermos and leaves out one letter.' },
      { from: 'box', to: 'api', label: 'search termos', note: 'The API passes the text on.' },
      { from: 'api', to: 'engine', label: 'look up termos', note: 'The engine looks for exactly this word.' },
      { at: 'engine', note: 'No product text contains “termos”.', set: { engine: 'hot' }, tag: { engine: 'no entry' } },
      { from: 'engine', to: 'api', label: '0 results', kind: 'error', note: 'Eleven flasks are in stock, and the shopper sees an empty page.' },
    ],
  },
  options: [
    {
      id: 'misspelling-list',
      text: 'Keep a list of known misspellings and the word each one means',
      correct: false,
      why: 'A list is exact and easy to check, and it works well for the mistakes that keep coming back. But 7 in 10 misspellings in your log were seen once, so next month brings many that are not on the list. Someone also has to keep adding to it.',
      flow: {
        label: 'The list covers old mistakes, and a new misspelling still finds nothing',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'You write down last month’s common mistakes, each with the correct word.', tag: { api: 'word list' } },
          { from: 'box', to: 'api', label: 'search thrmos', note: 'A shopper makes a mistake that nobody made before.' },
          { from: 'api', to: 'engine', label: 'look up thrmos', note: 'It is not on the list, so it goes through unchanged.' },
          { from: 'engine', to: 'api', label: '0 results', kind: 'error', note: 'The page is empty again.' },
        ],
      },
    },
    {
      id: 'part-words',
      text: 'Also match words that contain the typed letters in one piece',
      correct: false,
      why: 'Matching pieces helps someone who types only part of a name, such as “therm”. But “termos” is not a piece of “thermos”: the missing “h” sits inside it. Fuzzy matching on small letter groups is a different method, which this does not do.',
      flow: {
        label: 'The letters termos do not sit unbroken inside the word thermos, so nothing matches',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'search termos', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'inside any word?', note: 'The engine looks for words that contain `termos` as it stands.' },
          { at: 'engine', note: '“thermos” has an “h” between the “t” and the “e”, so it does not contain “termos”.', tag: { engine: 'no word' } },
          { from: 'engine', to: 'api', label: '0 results', kind: 'error', note: 'The page is still empty.' },
        ],
      },
    },
    {
      id: 'one-edit',
      text: 'When nothing matches, try the words that are one letter away',
      correct: true,
      why: 'One letter added, removed or replaced turns “termos” into “thermos”, a word the index knows. This works for mistakes nobody has made before, because it compares with your own product words. Engines call this fuzzy matching with an edit distance of 1, and running it only after an empty result leaves good searches alone.',
      flow: {
        label: 'After an empty result the engine tries words one letter away and finds thermos',
        w: 24,
        h: 10,
        nodes: [shopper, box, api, { ...engine, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'search termos', note: 'The same search arrives.' },
          { from: 'api', to: 'engine', label: 'look up termos', note: 'The exact word is tried first.' },
          { from: 'engine', to: 'api', label: '0 results', kind: 'response', note: 'Nothing matches, so there is a reason to guess.' },
          { from: 'api', to: 'engine', label: 'fuzzy: termos', note: 'The API asks again and allows one changed letter.' },
          { at: 'engine', note: 'Adding one “h” gives “thermos”, which is in the index.', set: { engine: 'good' }, tag: { engine: '1 letter away' } },
          { from: 'engine', to: 'api', label: '11 flasks', kind: 'response', note: 'The shopper sees the flasks, perhaps with a few wrong guesses. Say on the page which word you searched for.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shop assistant hears you ask for a “termos”. There is no such thing on the shelves, so they think of what is nearly the same word and show you the thermos flasks.',
  costs:
    'A guess can be wrong, mostly with short words, so many engines allow no change at all for very short ones. Two mistakes in one word still find nothing. A typo is also missed when it spells another real word, or when a second word in the search already finds something.',
  lesson: { track: 'generic-cs', slug: 'edit-distance' },
  bottleneck: 'engine',
};
