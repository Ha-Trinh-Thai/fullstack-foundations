import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 0.4, w: 4.5, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 9, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'support bot', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'external' };
const history: FlowNode = { id: 'hist', label: 'chat history', x: 9, y: 9, w: 4.5, h: 2.4, kind: 'db' };

export const forgottenNumber: Scenario = {
  id: 'forgotten-number',
  title: 'Which order was that again?',
  situation:
    'In long chats the bot asks again for the order number that the shopper typed in the very first message. To keep requests cheap, the code sends only the last 20 messages, and these chats reach about 60.',
  question: 'How do you keep long chats affordable without losing the thread?',
  problem: {
    label: 'Only the last 20 messages are sent, so the message with the order number is missing',
    w: 24,
    h: 12,
    nodes: [shopper, api, bot, history],
    hops: [
      { from: 'hist', to: 'api', label: 'last 20 of 60', kind: 'data', note: 'The first 40 messages are left out of the request.' },
      { from: 'api', to: 'bot', label: 'no number', note: 'The API keeps no memory, so the model sees only what is sent.' },
      { from: 'bot', to: 'shop', label: '"which order?"', kind: 'error', note: 'The shopper typed it long ago and has to type it again.', set: { bot: 'hot' }, tag: { bot: 'no number' } },
    ],
  },
  options: [
    {
      id: 'summarise',
      text: 'Summarise the old messages instead of dropping them',
      correct: true,
      why: 'When the chat grows large, have the model write a summary of it (compaction, in beta) and send that in place of the old turns. It usually keeps the thread, but a summary is shorter than its source and can lose a detail. So also save the order number with the chat in your database and send it along. Dropping old messages by hand can even get requests rejected on some models.',
      flow: {
        label: 'The old turns are replaced by a summary, so later requests are short and still name the order',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, history],
        hops: [
          { from: 'api', to: 'bot', label: 'summarise all', note: 'Once the chat is long, the whole history is sent to be summarised.' },
          { from: 'bot', to: 'hist', label: 'summary', kind: 'data', note: 'The summary takes the place of the messages it covers.', tag: { hist: 'shorter' } },
          { from: 'hist', to: 'api', label: 'summary + new', kind: 'data', note: 'Later requests carry it, followed by the newer turns.' },
          { from: 'api', to: 'bot', label: 'short request', note: 'The order number travels in the summary, and in the saved copy.' },
          { from: 'bot', to: 'shop', label: '"order 42 is…"', kind: 'response', note: 'The bot answers without asking again.', set: { bot: 'good' } },
        ],
      },
    },
    {
      id: 'keep-forty',
      text: 'Keep the last 40 messages rather than the last 20',
      correct: false,
      why: 'A wider window helps the chats that are only a little too long. These reach 60 messages, so message one still falls off, only later, and every request now costs more.',
      flow: {
        label: 'With 40 messages kept the first one is still dropped in a chat of 60',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, history],
        hops: [
          { from: 'hist', to: 'api', label: 'last 40 of 60', kind: 'data', note: 'Twice as much is sent, and paid for.' },
          { from: 'api', to: 'bot', label: 'no number', note: 'The first 20 messages are still missing.' },
          { from: 'bot', to: 'shop', label: '"which order?"', kind: 'error', note: 'The same question returns, just later in the chat.', set: { bot: 'hot' }, tag: { bot: 'no number' } },
        ],
      },
    },
    {
      id: 'tell-remember',
      text: 'Tell the bot to remember order numbers all chat long',
      correct: false,
      why: 'Instructions shape how the model uses what it is given, so this is fine while the number is still in the request. Once that message is left out, there is nothing to remember it from.',
      flow: {
        label: 'The instruction to remember cannot bring back a message that was not sent',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, history],
        hops: [
          { from: 'hist', to: 'api', label: 'last 20 of 60', kind: 'data', note: 'The history is trimmed as before.' },
          { from: 'api', to: 'bot', label: 'rule, no number', note: 'The rule arrives, but the number does not.' },
          { from: 'bot', to: 'shop', label: '"which order?"', kind: 'error', note: 'Or worse, it may guess a number.', set: { bot: 'hot' }, tag: { bot: 'no number' } },
        ],
      },
    },
  ],
  explainSimply:
    'You ring a helpline and a new person picks up every minute, reading only the last page of notes. Instead of throwing old pages away, someone writes a short recap on top, and the order number is also written on the file cover.',
  costs:
    'Writing a summary is one more paid model call, and compaction is a beta feature that may change. You need tests that check what the summary keeps.',
  lesson: { track: 'ai', slug: 'claude-long-conversations' },
  bottleneck: 'bot',
};
