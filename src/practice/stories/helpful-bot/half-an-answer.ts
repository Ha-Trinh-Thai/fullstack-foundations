import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 4.5, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 9, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'support bot', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'external' };

export const halfAnAnswer: Scenario = {
  id: 'half-an-answer',
  title: 'The guide that ends at step five',
  situation:
    'Shoppers asking how to set up the coffee machine get five of the nine steps, ending mid-sentence. The logs show `stop_reason: max_tokens` on these replies, the request sets `max_tokens` to 400, and the full guide needs about 700.',
  question: 'Long answers arrive broken off. What do you change?',
  problem: {
    label: 'The reply hits the token limit and the shop shows half a guide as if it were whole',
    w: 24,
    h: 9,
    nodes: [shopper, api, bot],
    hops: [
      { from: 'shop', to: 'api', label: 'how to set up?', note: 'A shopper wants the whole guide.' },
      { from: 'api', to: 'bot', label: 'limit 400', note: 'The limit covers everything the model writes.' },
      { from: 'bot', to: 'api', label: '5 of 9 steps', kind: 'error', note: 'The model reaches the limit and stops. It is still a normal 200 response.', set: { bot: 'hot' }, tag: { bot: 'max_tokens' } },
      { from: 'api', to: 'shop', label: '"Then press the"', kind: 'error', note: 'The code shows the text without looking at why it ended.', set: { shop: 'hot' } },
    ],
  },
  options: [
    {
      id: 'trim-sentence',
      text: 'Trim each reply back to its last complete sentence',
      correct: false,
      why: 'It hides the ragged ending, which looks tidier in a chat window. The missing steps are still missing, and now nothing even hints that the guide goes on.',
      flow: {
        label: 'The reply is trimmed to a full sentence and the shopper thinks the guide ends at step five',
        w: 24,
        h: 9,
        nodes: [shopper, api, bot],
        hops: [
          { from: 'bot', to: 'api', label: '5 of 9 steps', kind: 'error', note: 'The model is cut off as before.' },
          { at: 'api', note: 'The code drops the unfinished sentence.', tag: { api: 'trimmed' } },
          { from: 'api', to: 'shop', label: 'neat 5 steps', kind: 'error', note: 'The shopper stops at step five, sure the job is done.', set: { shop: 'hot' }, tag: { shop: '4 missing' } },
        ],
      },
    },
    {
      id: 'handle-limit',
      text: 'Detect cut-off replies in code, and allow longer ones',
      correct: true,
      why: 'Check `stop_reason` before reading the text, and raise `max_tokens`, for example to 4,096: it is a ceiling, so short answers cost no more. Thinking counts toward it too. A very long reply can still hit it, so then retry with more room or say that the answer is incomplete.',
      flow: {
        label: 'The code sees the limit was hit, asks again with more room and delivers all nine steps',
        w: 24,
        h: 9,
        nodes: [shopper, api, bot],
        hops: [
          { from: 'bot', to: 'api', label: '5 of 9 steps', kind: 'error', note: 'A first reply under the old limit.' },
          { at: 'api', note: 'The code reads why the reply ended and does not show it.', tag: { api: 'cut off' } },
          { from: 'api', to: 'bot', label: 'limit 4,096', note: 'The same request goes again with more room, and later requests use this limit from the start.' },
          { from: 'bot', to: 'api', label: '9 steps', kind: 'response', note: 'The model finishes on its own, at about 700 tokens.', tag: { bot: 'end_turn' } },
          { from: 'api', to: 'shop', label: 'whole guide', kind: 'response', note: 'Only a finished answer is shown as complete.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'send-again',
      text: 'When it happens, send the very same request again',
      correct: false,
      why: 'Retrying helps with a passing fault such as a busy server. This is no fault: the guide needs about 700 tokens and the request still allows 400, so every try is cut off and each one is billed.',
      flow: {
        label: 'The same request with the same limit is cut off again and paid for twice',
        w: 24,
        h: 9,
        nodes: [shopper, api, bot],
        hops: [
          { from: 'bot', to: 'api', label: 'cut off', kind: 'error', note: 'The first reply stops at the limit.' },
          { from: 'api', to: 'bot', label: 'limit 400', note: 'Nothing about the request has changed.' },
          { from: 'bot', to: 'api', label: 'cut off', kind: 'error', note: 'So it stops short again, and you pay again.', tag: { bot: 'max_tokens' } },
          { from: 'api', to: 'shop', label: 'half a guide', kind: 'error', note: 'The shopper waited longer for the same result.', set: { shop: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'You give someone a small card and ask for directions. When the card is full they stop mid-word. Look for the sign that they ran out of space, and hand over a bigger card.',
  costs:
    'Longer replies cost more and take longer to arrive. Every place that reads a reply now has to handle the unfinished case.',
  lesson: { track: 'ai', slug: 'claude-content-stop-reasons' },
  bottleneck: 'shop',
};
