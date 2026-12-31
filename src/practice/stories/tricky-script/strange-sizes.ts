import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const map: FlowNode = { id: 'map', label: 'map', sub: 'three texts', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const parse: FlowNode = { id: 'parse', label: 'parseInt', x: 10, y: 4, w: 5, h: 2, kind: 'pattern' };
const page: FlowNode = { id: 'page', label: 'page', sub: 'quantities', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const strangeSizes: Scenario = {
  id: 'strange-sizes',
  title: 'Ten, NaN, two',
  situation:
    'A stock form sends three quantities as the texts `[\'10\', \'10\', \'10\']`, with no spaces in them. The script turns them into numbers with `texts.map(parseInt)`, and the page shows 10, NaN and 2.',
  question: 'What should you change so that all three come out as 10?',
  problem: {
    label: 'Each position in the list is read by parseInt as the number base, so two answers are wrong',
    w: 24,
    h: 10,
    nodes: [map, parse, page],
    hops: [
      { from: 'map', to: 'parse', label: "'10', 0", note: '`map` passes the text and its position. `parseInt` takes the second value as the base, and 0 means base 10 here.', tag: { parse: '10' } },
      { from: 'map', to: 'parse', label: "'10', 1", note: 'There is no base 1, so the answer is `NaN`.', tag: { parse: 'NaN' } },
      { from: 'map', to: 'parse', label: "'10', 2", note: 'In base 2 the digits `10` mean two.', tag: { parse: '2' } },
      { from: 'parse', to: 'page', label: '10, NaN, 2', kind: 'error', note: 'The same text gave three different numbers.', set: { page: 'hot' }, tag: { page: 'wrong' } },
    ],
  },
  options: [
    {
      id: 'trim',
      text: 'First run `trim` over each of the texts',
      correct: false,
      why: '`trim` is useful when typed values carry stray spaces. These texts have none, so nothing changes. The second `map` still hands `parseInt` each position as its base.',
      flow: {
        label: 'Trimming leaves the texts as they were, and the positions still reach parseInt',
        w: 24,
        h: 10,
        nodes: [{ ...map, sub: 'trimmed texts' }, parse, { ...page, tone: 'hot' }],
        hops: [
          { at: 'map', note: 'A first pass trims each text. They come out unchanged.' },
          { from: 'map', to: 'parse', label: "'10', 1", note: 'The next `map` passes text and position, as before.', tag: { parse: 'NaN' } },
          { from: 'parse', to: 'page', label: '10, NaN, 2', kind: 'error', note: 'The page shows the same three results.', tag: { page: 'wrong' } },
        ],
      },
    },
    {
      id: 'radix-after',
      text: 'Change it to `.map(parseInt, 10)`',
      correct: false,
      why: 'Naming the base 10 is a good habit, but it has to be inside the call to `parseInt`. The second argument of `map` only sets `this` for the function, which `parseInt` ignores. The position is still passed as the base.',
      flow: {
        label: 'The 10 given to map never becomes the base, so the results do not change',
        w: 24,
        h: 10,
        nodes: [map, parse, { ...page, tone: 'hot' }],
        hops: [
          { at: 'map', note: 'The 10 is kept by `map` as the value of `this`.', tag: { map: 'this = 10' } },
          { from: 'map', to: 'parse', label: "'10', 1", note: '`parseInt` still receives the position in second place.', tag: { parse: 'NaN' } },
          { from: 'parse', to: 'page', label: '10, NaN, 2', kind: 'error', note: 'Nothing has changed on the page.', tag: { page: 'wrong' } },
        ],
      },
    },
    {
      id: 'wrap',
      text: 'Wrap it: `text => parseInt(text, 10)`',
      correct: true,
      why: 'Write `texts.map(text => parseInt(text, 10))`. The arrow takes only the text and chooses the base itself, so the position never reaches `parseInt`. It still accepts `10px` as 10 and gives `NaN` for an empty text, so check real input.',
      flow: {
        label: 'The arrow passes only the text and base 10, so every answer is 10',
        w: 24,
        h: 10,
        nodes: [{ ...map, sub: 'own function' }, parse, { ...page, tone: 'hot' }],
        hops: [
          { from: 'map', to: 'parse', label: "'10', 10", note: 'The arrow drops the position and passes base 10.', tag: { parse: '10' } },
          { at: 'parse', note: 'All three calls now look the same.' },
          { from: 'parse', to: 'page', label: '10, 10, 10', kind: 'response', note: 'The quantities match what was typed.', set: { page: 'good' }, tag: { page: 'correct' } },
        ],
      },
    },
  ],
  explainSimply:
    'A clerk is handed each ticket together with its place in the pile, and takes the place number as the rule for reading it. Hand over only the ticket and tell the clerk the rule yourself.',
  costs:
    'A little more to type, and the same care is needed wherever you hand a ready-made function to `map`. `map(Number)` also works for these texts, but it treats odd input differently.',
  lesson: { track: 'frontend', slug: 'js-values-types' },
  bottleneck: 'page',
};
