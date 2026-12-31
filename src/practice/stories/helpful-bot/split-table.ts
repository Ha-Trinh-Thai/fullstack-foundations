import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const page: FlowNode = { id: 'page', label: 'fee page', sub: '3 tables', x: 0.3, y: 0.4, w: 4.5, h: 2.4, kind: 'plain' };
const cut: FlowNode = { id: 'cut', label: 'indexer', sub: 'every 500 chars', x: 9, y: 0.4, w: 5, h: 2.4, kind: 'worker' };
const store: FlowNode = { id: 'store', label: 'pieces', x: 19, y: 0.4, w: 4.5, h: 2.4, kind: 'db' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'gets 4 pieces', x: 19, y: 8, w: 4.5, h: 2.4, kind: 'external' };
const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 8, w: 4.5, h: 2.4, kind: 'client' };

export const splitTable: Scenario = {
  id: 'split-table',
  title: 'Two bare numbers',
  situation:
    'Asked what it costs to send a parcel to Norway, the bot quotes the price of a return. The fee page has three tables that look alike, the indexer cuts it every 500 characters, and the model got "Norway 12 19" without anything saying which table or what each number means.',
  question: 'The right line is found but cannot be understood. What do you change?',
  problem: {
    label: 'A cut every 500 characters leaves a table line without the words that explain its numbers',
    w: 24,
    h: 11,
    nodes: [page, cut, store, bot, shopper],
    hops: [
      { from: 'page', to: 'cut', label: 'page text', kind: 'data', note: 'The cut counts characters and ignores the tables.' },
      { from: 'cut', to: 'store', label: 'Norway 12 19', kind: 'data', note: 'The line lands in a piece far from the top of its table.' },
      { from: 'store', to: 'bot', label: 'bare numbers', kind: 'error', note: 'The piece is found by the word Norway, but 12 and 19 could mean anything.', set: { bot: 'hot' } },
      { from: 'bot', to: 'shop', label: 'return fee', kind: 'error', note: 'The model guesses which table it was.', tag: { bot: 'guessed' } },
    ],
  },
  options: [
    {
      id: 'more-pieces',
      text: 'Give the model 10 pieces per question instead of 4',
      correct: false,
      why: 'More pieces help when the right one sits just below the cut. This line was already found. The headings of all three tables may now arrive too, but nothing says which one the loose line came from.',
      flow: {
        label: 'Ten pieces bring all three headings, and the loose line still cannot be matched to one',
        w: 24,
        h: 11,
        nodes: [page, cut, store, { ...bot, sub: 'gets 10 pieces' }, shopper],
        hops: [
          { from: 'store', to: 'bot', label: '10 pieces', kind: 'data', note: 'More of the page arrives, and you pay for it.' },
          { at: 'bot', note: 'Three headings and one loose line, with no link between them.', set: { bot: 'hot' }, tag: { bot: 'which one?' } },
          { from: 'bot', to: 'shop', label: 'maybe wrong', kind: 'error', note: 'It still has to guess.' },
        ],
      },
    },
    {
      id: 'smaller-pieces',
      text: 'Cut the pages into pieces of 200 characters instead',
      correct: false,
      why: 'Smaller pieces can match a narrow question more sharply. Here they cut the tables into even more parts, so more lines are stranded without their headings.',
      flow: {
        label: 'Smaller pieces strand even more table lines',
        w: 24,
        h: 11,
        nodes: [page, { ...cut, sub: 'every 200 chars' }, store, bot, shopper],
        hops: [
          { from: 'page', to: 'cut', label: 'page text', kind: 'data', note: 'The same page is indexed again.' },
          { from: 'cut', to: 'store', label: 'more cuts', kind: 'data', note: 'Each table is now spread over several pieces.', tag: { store: 'more loose' } },
          { from: 'store', to: 'bot', label: 'bare numbers', kind: 'error', note: 'The line is as unexplained as before.', set: { bot: 'hot' } },
          { from: 'bot', to: 'shop', label: 'return fee', kind: 'error', note: 'The guess goes to the shopper.' },
        ],
      },
    },
    {
      id: 'row-labels',
      text: 'Write each table row out with its column names',
      correct: true,
      why: 'Turn every line into a sentence with the table’s title and its column names, such as "Sending fees: country Norway, standard 12, express 19", and cut only between those sentences. Then each piece explains itself. It needs the page parsed as a table and indexed again, and the model can still misread.',
      flow: {
        label: 'Each table line is written with its title and column names before it is stored',
        w: 24,
        h: 11,
        nodes: [page, { ...cut, sub: 'row by row' }, store, bot, shopper],
        hops: [
          { from: 'page', to: 'cut', label: 'tables', kind: 'data', note: 'The parser keeps which cell belongs to which column.' },
          { from: 'cut', to: 'store', label: 'full sentences', kind: 'data', note: 'Each line repeats the title and column names.' },
          { from: 'store', to: 'bot', label: 'Sending: Norway', kind: 'response', note: 'The piece says it is a sending fee, and what each number is.', set: { bot: 'good' } },
          { from: 'bot', to: 'shop', label: '12 and 19', kind: 'response', note: 'The shopper gets the standard and express price.' },
        ],
      },
    },
  ],
  explainSimply:
    'Cut a price list into strips and one strip says "Norway 12 19". Twelve what, for what? If every line is written out in full first, any strip still makes sense.',
  costs:
    'You need to read tables as tables, not as plain text, and check the output when a page’s layout changes. Repeating the names makes the pieces longer.',
  lesson: { track: 'ai', slug: 'rag-loading-parsing' },
  bottleneck: 'bot',
};
