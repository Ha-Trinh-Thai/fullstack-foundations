import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4.3, w: 4, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 8.5, y: 4.3, w: 4.5, h: 2.4, kind: 'server' };
const vec: FlowNode = { id: 'vec', label: 'vector search', sub: 'by meaning', x: 19, y: 0.3, w: 4.5, h: 2.4, kind: 'db' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'gets 4 pages', x: 19, y: 8.3, w: 4.5, h: 2.4, kind: 'external' };

export const missingPage: Scenario = {
  id: 'missing-page',
  title: 'The page with the error code',
  situation:
    'A shopper types "checkout shows E-4012". A help page is titled with exactly that code, but the bot replies with general card advice. The bot searches by meaning only, the model gets the top 4 of 300 pages, and the E-4012 page ranks 37th.',
  question: 'The right page exists but never reaches the model. What do you change?',
  problem: {
    label: 'Vector search ranks general payment pages above the page with the exact error code',
    w: 24,
    h: 11,
    nodes: [shopper, api, vec, bot],
    hops: [
      { from: 'shop', to: 'api', label: 'error E-4012', note: 'The shopper copies the code from the screen.' },
      { from: 'api', to: 'vec', label: 'search', kind: 'data', note: 'The question becomes a vector, and pages with a similar meaning are looked up.' },
      { from: 'vec', to: 'api', label: '4 general pages', kind: 'response', note: 'A code carries little meaning, so pages about payment trouble look just as close.', tag: { vec: 'E-4012: 37th' } },
      { from: 'api', to: 'bot', label: '4 pages', note: 'The page with the answer is not among them.', set: { bot: 'hot' }, tag: { bot: 'wrong pages' } },
    ],
  },
  options: [
    {
      id: 'more-results',
      text: 'Give the model the top 20 pages instead of the top 4',
      correct: false,
      why: 'Fetching more helps when the right page sits just below the cut. This one ranks 37th, so 20 still misses it. The model also has to read five times as many pages, most of them not useful, and you pay for all of them.',
      flow: {
        label: 'Twenty pages are sent to the model and the page ranked 37th is still not among them',
        w: 24,
        h: 11,
        nodes: [shopper, api, vec, { ...bot, sub: 'gets 20 pages', tone: 'hot' }],
        hops: [
          { from: 'api', to: 'vec', label: 'top 20', kind: 'data', note: 'The same search, with a longer list.' },
          { from: 'vec', to: 'api', label: '20 pages', kind: 'response', note: 'The order is unchanged, so the page is still far down.', tag: { vec: 'E-4012: 37th' } },
          { from: 'api', to: 'bot', label: '20 pages', note: 'Five times the text, and still no answer in it.', tag: { bot: 'no answer' } },
        ],
      },
    },
    {
      id: 'larger-embedding',
      text: 'Move to a larger embedding model and index every page again',
      correct: false,
      why: 'A larger embedding model can improve matching by meaning, which matters for questions that share no words with the page. An exact code is a different problem: it has almost no meaning to match. Here the page only climbs to 9th, after the work of indexing everything again.',
      flow: {
        label: 'After indexing all pages again with a larger model, the code page is still outside the top four',
        w: 24,
        h: 11,
        nodes: [shopper, api, { ...vec, sub: 'larger model' }, { ...bot, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'vec', label: 're-index 300', kind: 'data', note: 'Every page needs a new vector before search can use the new model.' },
          { from: 'api', to: 'vec', label: 'search', kind: 'data', note: 'The same question is asked again.' },
          { from: 'vec', to: 'api', label: '4 pages', kind: 'response', note: 'The page moved up, but a code is still hard to match by meaning.', tag: { vec: 'E-4012: 9th' } },
          { from: 'api', to: 'bot', label: '4 pages', note: 'The model still does not see it.', tag: { bot: 'wrong pages' } },
        ],
      },
    },
    {
      id: 'hybrid',
      text: 'Run a keyword search too, and merge both result lists',
      correct: true,
      why: 'Keyword search matches the exact code, which vectors blur, and vector search still covers questions worded unlike the page. Merging the two lists puts the E-4012 page into the top 4. A noisy keyword list can also push a good page down, so test codes and plain questions alike.',
      flow: {
        label: 'Keyword and vector results are merged, and the exact code page reaches the model',
        w: 24,
        h: 11,
        nodes: [shopper, api, vec, { ...bot, tone: 'hot' }, { id: 'kw', label: 'keyword search', sub: 'exact words', x: 19, y: 4.3, w: 4.5, h: 2.4, kind: 'db' }],
        hops: [
          { from: 'api', to: ['vec', 'kw'], label: 'search', kind: 'data', note: 'The same question goes to both searches.' },
          { from: 'vec', to: 'api', label: 'general pages', kind: 'response', note: 'Meaning search returns its usual list.' },
          { from: 'kw', to: 'api', label: 'E-4012 page', kind: 'response', note: 'The code matches word for word, so its page is first here.' },
          { at: 'api', note: 'The API merges the lists by each page’s position in them.', tag: { api: 'merged' } },
          { from: 'api', to: 'bot', label: '4 pages', note: 'The page about E-4012 is now among them.', set: { bot: 'good' }, tag: { bot: 'right page' } },
        ],
      },
    },
  ],
  explainSimply:
    'You ask a librarian for "the book with code E-4012". One who only thinks about topics brings books about money. You also need one who checks the catalogue for that exact code, and then you put both piles together.',
  costs:
    'You now keep two indexes and a merge step, and you have to test that keyword matches do not crowd out good pages.',
  lesson: { track: 'ai', slug: 'rag-hybrid-reranking' },
  bottleneck: 'bot',
};
