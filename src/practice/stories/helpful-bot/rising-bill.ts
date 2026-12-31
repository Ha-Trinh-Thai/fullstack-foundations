import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4, w: 4.5, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 9, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'billed per token', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'external' };

export const risingBill: Scenario = {
  id: 'rising-bill',
  title: 'The bill that grows with every hello',
  situation:
    'The bot’s bill has tripled with its popularity, and to answer common questions without a search, each message now sends the same 6,000 tokens of instructions and main help pages, then about 200 tokens of chat. Replies are short, about 300 tokens. Messages arrive several times a minute, and the usage report charges all 6,200 input tokens at the normal price.',
  question: 'How do you bring the bill down without losing answers?',
  problem: {
    label: 'Every message makes the model process the same long instructions again at full price',
    w: 24,
    h: 12,
    nodes: [shopper, api, bot],
    hops: [
      { from: 'shop', to: 'api', label: 'where is my order?', note: 'One short question.' },
      { from: 'api', to: 'bot', label: '6,200 tokens', note: 'The same long start goes first, then the question.', tag: { bot: 'full price' } },
      { from: 'shop', to: 'api', label: 'can I return it?', note: 'Another shopper, a few seconds later.' },
      { from: 'api', to: 'bot', label: '6,200 tokens', kind: 'error', note: 'The model processes the same 6,000 tokens again, and you pay again.', set: { bot: 'hot' }, tag: { bot: 'full price' } },
    ],
  },
  options: [
    {
      id: 'short-answers',
      text: 'Ask the bot to give shorter answers',
      correct: false,
      why: 'Shorter answers cut output tokens, which helps when long replies are a large part of the bill, and shoppers may like them. Here most of the cost is the repeated input, which stays exactly as long.',
      flow: {
        label: 'Answers get shorter while the same long input is still paid for on every message',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'bot', label: '6,200 tokens', note: 'The request is unchanged.' },
          { from: 'bot', to: 'api', label: 'shorter reply', kind: 'response', note: 'This saves a little on output.' },
          { from: 'api', to: 'bot', label: '6,200 tokens', kind: 'error', note: 'The large part of the bill is still there.', tag: { bot: 'full price' } },
        ],
      },
    },
    {
      id: 'fewer-pages',
      text: 'Send only half of the help pages',
      correct: false,
      why: 'Trimming pages helps when some are never relevant, and you should drop those. These are the main pages, so cutting half saves money by leaving answers out. What remains is still paid for in full each time.',
      flow: {
        label: 'Sending half the pages costs less but some questions lose their answer and the rest is still repeated',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'bot', label: 'half the pages', note: 'The request is smaller.' },
          { from: 'shop', to: 'api', label: 'warranty?', note: 'This page was among those removed.' },
          { from: 'api', to: 'bot', label: 'no warranty page', kind: 'error', note: 'The model cannot answer from what it was not sent.', tag: { bot: 'page missing' } },
          { at: 'bot', note: 'The pages that are left are still processed afresh on every message.' },
        ],
      },
    },
    {
      id: 'cache-prefix',
      text: 'Cache the unchanging start of the prompt',
      correct: true,
      why: 'The API stores the processed start and reuses it at a much lower price. It only works if that start is identical, so the time, names and questions go after the cache marker, and if messages come often enough to keep the entry alive. Check the usage report to see that tokens are really read back.',
      flow: {
        label: 'The first message stores the unchanging start and later messages read it from the cache',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, tone: 'hot' }, { id: 'cache', label: 'prompt cache', sub: 'same start only', x: 19, y: 9, w: 4.5, h: 2.4, kind: 'cache' }],
        hops: [
          { from: 'api', to: 'bot', label: 'start marked', note: 'The marker sits after the last block that never changes.' },
          { from: 'bot', to: 'cache', label: 'write once', kind: 'data', note: 'Writing costs a little more than normal input.' },
          { from: 'api', to: 'bot', label: 'next message', note: 'The start is identical and the entry is still fresh.' },
          { from: 'cache', to: 'bot', label: 'read 6,000', kind: 'response', note: 'The stored work is reused at a much lower price. The chat part and the reply are still paid in full.', set: { bot: 'good' }, tag: { bot: 'mostly cached' } },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine a paid helper who re-reads the whole staff handbook before every customer. If customers keep coming, they can remember it and charge far less for that part. It works only if the handbook has not changed by one letter.',
  costs:
    'Anything that changes, such as the time, has to stay out of the start. Writes cost extra, so a quiet night with long gaps can cost more than no cache.',
  lesson: { track: 'ai', slug: 'claude-prompt-caching' },
  bottleneck: 'bot',
};
