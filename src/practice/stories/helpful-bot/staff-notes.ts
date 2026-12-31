import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 0.4, w: 4, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 8.5, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'support bot', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'external' };
const index: FlowNode = { id: 'idx', label: 'page index', sub: 'staff + customer', x: 8.5, y: 9, w: 4.5, h: 2.4, kind: 'db' };

export const staffNotes: Scenario = {
  id: 'staff-notes',
  title: 'The note meant for colleagues',
  situation:
    'A shopper got a reply quoting an internal note: "give 10% off to anyone who complains twice". Staff and customers use one page index, each page is marked "staff" or "customer", and the search ignores the mark.',
  question: 'A customer was shown text written for colleagues. What do you change?',
  problem: {
    label: 'The search returns a staff note to a customer’s question and the model quotes it',
    w: 24,
    h: 12,
    nodes: [shopper, api, bot, index],
    hops: [
      { from: 'shop', to: 'api', label: 'my order is late', note: 'A customer writes in, not for the first time.' },
      { from: 'api', to: 'idx', label: 'search all', kind: 'data', note: 'The nearest pages are picked, whoever they were written for.' },
      { from: 'idx', to: 'api', label: 'staff note', kind: 'error', note: 'The note about complaints matches well, so it comes back.', set: { idx: 'hot' } },
      { from: 'api', to: 'bot', label: 'note + question', kind: 'data', note: 'Now the model holds text this reader should never see.' },
      { from: 'bot', to: 'shop', label: '"complain twice"', kind: 'error', note: 'The model quotes it to the customer. Nothing in any log looks wrong.', set: { shop: 'down' } },
    ],
  },
  options: [
    {
      id: 'filter-search',
      text: 'Search only the pages this reader is cleared for',
      correct: true,
      why: 'The filter goes inside the search query, with the reader’s role taken from the login session, never from the message. Text the model is not sent, it cannot quote. It holds only if the marks are right and updated when a page changes, and answer caches and logs need the same care.',
      flow: {
        label: 'The search filters by the reader taken from the session, so the staff note never reaches the model',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, { ...index, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'my order is late', note: 'The session says this is a customer.' },
          { from: 'api', to: 'idx', label: 'customer only', kind: 'data', note: 'The `WHERE` clause drops staff rows before anything is ranked.' },
          { from: 'idx', to: 'api', label: 'customer pages', kind: 'response', note: 'The staff note was never a candidate.', set: { idx: 'good' } },
          { from: 'api', to: 'bot', label: 'allowed text', kind: 'data', note: 'The model sees only what this shopper may read.' },
          { from: 'bot', to: 'shop', label: 'delivery help', kind: 'response', note: 'The shopper gets an answer from public pages.' },
        ],
      },
    },
    {
      id: 'tell-bot',
      text: 'Tell the bot never to quote a page meant for staff',
      correct: false,
      why: 'It is cheap and makes a direct quote less likely. But it is advice to a model, not a lock: the staff text is still in the request, and a clever question can draw it out or get it retold in other words.',
      flow: {
        label: 'The staff note still reaches the model, and a clever question gets it retold',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, { ...index, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'how to get 10%?', note: 'A shopper asks in a different way.' },
          { from: 'idx', to: 'api', label: 'staff note', kind: 'error', note: 'The search is unchanged, so the note still comes back.' },
          { from: 'api', to: 'bot', label: 'rule + note', note: 'The new rule and the secret sit in the same request.' },
          { from: 'bot', to: 'shop', label: '"complain again"', kind: 'error', note: 'The bot does not quote the page, but gives its content away.', set: { shop: 'down' }, tag: { bot: 'retold' } },
        ],
      },
    },
    {
      id: 'block-copies',
      text: 'Block any reply that copies a line from a staff page',
      correct: false,
      why: 'An output check catches word-for-word leaks and tells you that one nearly happened. It cannot reliably catch a summary, a translation or a single figure in new words, and the model is still handed the staff text.',
      flow: {
        label: 'A copy check blocks an exact quote but lets the same fact through in new words',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, { ...index, tone: 'hot' }],
        hops: [
          { from: 'idx', to: 'api', label: 'staff note', kind: 'error', note: 'The note is still found and still sent on.' },
          { from: 'bot', to: 'api', label: 'exact quote', kind: 'error', note: 'The check matches the line and stops this one.', tag: { api: 'blocked' } },
          { from: 'bot', to: 'api', label: 'in own words', kind: 'error', note: 'The next reply says the same thing differently.', tag: { api: 'passed' } },
          { from: 'api', to: 'shop', label: '10% if you insist', kind: 'error', note: 'The customer learns the internal rule after all.', set: { shop: 'down' } },
        ],
      },
    },
  ],
  explainSimply:
    'A librarian who may hand you only the public shelf cannot show you the staff cupboard by mistake. Giving you the whole cupboard and saying "please don’t read that one aloud" is not the same.',
  costs:
    'Every page needs a correct mark, and the index must follow when a page is restricted. Someone who should see a page but is marked wrongly gets no answer from it.',
  lesson: { track: 'ai', slug: 'rag-security-permissions' },
  bottleneck: 'idx',
};
