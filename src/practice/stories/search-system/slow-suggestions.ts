import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', sub: '400,000 names', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };

export const slowSuggestions: Scenario = {
  id: 'slow-suggestions',
  title: 'Suggestions trail behind the typing',
  situation:
    'A new list under the box suggests 8 product names that start with what the shopper has typed. At each letter the API checks all 400,000 different names (many products share one), held in its memory in no useful order, and then keeps the first 8 matches. The API’s processor is now at 100%, and the suggestions arrive after the shopper has typed further.',
  question: 'How do you make a suggestion cheap to find?',
  problem: {
    label: 'For every letter typed, the API checks all 400,000 product names to find eight suggestions',
    w: 24,
    h: 10,
    nodes: [shopper, box, api],
    hops: [
      { from: 'shop', to: 'box', label: 't, th, the', note: 'A shopper starts to type “thermos”.' },
      { from: 'box', to: 'api', label: 'suggest "the"', note: 'Each new letter asks for a fresh list of suggestions.' },
      { at: 'api', note: 'All 400,000 names are compared with the three letters.', tag: { api: 'checks all' } },
      { at: 'api', note: 'The next letter starts the same work again, for every shopper who is typing.', set: { api: 'hot' }, tag: { api: 'CPU 100%' } },
      { from: 'api', to: 'box', label: '8 names, late', kind: 'error', note: 'By the time the list arrives, the shopper has moved on.' },
    ],
  },
  options: [
    {
      id: 'fewer',
      text: 'Show only 3 suggestions under the box in place of 8',
      correct: false,
      why: 'A shorter list is easier to read on a phone and makes a smaller answer. But the code checks every name before it cuts the list, so the work is the same whether it keeps 8 or 3.',
      flow: {
        label: 'With three suggestions the API still checks all 400,000 names before cutting the list',
        w: 24,
        h: 10,
        nodes: [shopper, box, { ...api, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'suggest "the"', note: 'The same request arrives.' },
          { at: 'api', note: 'All 400,000 names are checked, as before.', tag: { api: 'checks all' } },
          { at: 'api', note: 'Only now is the list cut, to 3 names.', tag: { api: 'keeps 3' } },
          { from: 'api', to: 'box', label: '3 names, late', kind: 'error', note: 'A shorter list, just as late.' },
        ],
      },
    },
    {
      id: 'popular',
      text: 'Sort the matching names so that the best sellers come first',
      correct: false,
      why: 'Putting popular products first makes better suggestions, and it is worth doing once they are fast. Here it adds a sort on top of the check of all 400,000 names, so each letter costs even more.',
      flow: {
        label: 'Sorting the matches by sales adds work after all the names have been checked',
        w: 24,
        h: 10,
        nodes: [shopper, box, { ...api, tone: 'hot' }],
        hops: [
          { from: 'box', to: 'api', label: 'suggest "the"', note: 'The same request arrives.' },
          { at: 'api', note: 'All 400,000 names are still checked to find the matches.', tag: { api: 'checks all' } },
          { at: 'api', note: 'Then the matches are sorted by sales. This is extra work.', tag: { api: 'plus sorting' } },
          { from: 'api', to: 'box', label: '8 names, later', kind: 'error', note: 'Better names, arriving even later.' },
        ],
      },
    },
    {
      id: 'trie',
      text: 'Keep the names in a tree with one branch for each letter',
      correct: true,
      why: 'This is a trie: you walk one step for each typed letter, and every name below that point starts with those letters. Names that start differently are never looked at. Collect names from there and stop at 8, because after one letter there can be very many below.',
      flow: {
        label: 'The API walks three letters down a tree and collects eight names from below that point',
        w: 24,
        h: 10,
        nodes: [shopper, box, { ...api, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'When the API starts, it puts every name into the tree, letter by letter.', tag: { api: 'builds tree' } },
          { from: 'box', to: 'api', label: 'suggest "the"', note: 'The same request arrives.' },
          { at: 'api', note: 'It steps down `t`, `h`, `e`. Three steps, however many names the shop has.', tag: { api: '3 steps' } },
          { at: 'api', note: 'It collects names below that point and stops at 8.', set: { api: 'good' }, tag: { api: 'stops at 8' } },
          { from: 'api', to: 'box', label: '8 names', kind: 'response', note: 'The list appears while the shopper is still on that word.' },
        ],
      },
    },
  ],
  explainSimply:
    'To find the words that start with “the” in a paper dictionary, you do not read it from page one. You open the T part, then Th, then The, and read a few words there.',
  costs:
    'The tree takes much more memory than a plain list, every API process holds its own copy, and new or renamed products must be put into it. The 8 names come in alphabetical order, so best sellers first needs extra data stored in the tree, and only the start of a name matches.',
  lesson: { track: 'generic-cs', slug: 'tries' },
  bottleneck: 'api',
};
