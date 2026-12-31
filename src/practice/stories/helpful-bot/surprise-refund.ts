import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 4.5, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 8.5, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'support bot', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'external' };
const pay: FlowNode = { id: 'pay', label: 'payments', x: 8.5, y: 9, w: 4.5, h: 2.4, kind: 'external' };

export const surpriseRefund: Scenario = {
  id: 'surprise-refund',
  title: 'The 900 euro refund',
  situation:
    'The bot has tools to look up orders and to refund them. After a shopper insisted at length that a parcel was broken, it refunded a 900 euro order in full. No colleague saw it, and the refund tool ran as soon as the model asked.',
  question: 'How do you stop this and keep the bot useful?',
  problem: {
    label: 'The model asks for a refund and the shop code pays it at once',
    w: 24,
    h: 12,
    nodes: [shopper, api, bot, pay],
    hops: [
      { from: 'shop', to: 'api', label: 'it arrived broken', note: 'The shopper presses the point again and again.' },
      { from: 'api', to: 'bot', label: 'chat + tools', note: 'The model may call any tool it was given.' },
      { from: 'bot', to: 'api', label: 'refund 900', kind: 'event', note: 'It is persuaded and asks for the refund.', set: { bot: 'hot' } },
      { from: 'api', to: 'pay', label: 'pay 900', kind: 'error', note: 'Nothing stands between the request and the money.', set: { pay: 'hot' }, tag: { pay: 'paid at once' } },
    ],
  },
  options: [
    {
      id: 'ask-care',
      text: 'Tell the bot in its instructions to be careful with refunds',
      correct: false,
      why: 'Clear instructions reduce careless calls and are worth writing. But a prompt is not a guarantee: a persistent or clever shopper can still talk the model into it, and then the code pays.',
      flow: {
        label: 'Careful instructions do not stop a persuasive shopper, and the code still pays',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, tone: 'hot' }, pay],
        hops: [
          { from: 'api', to: 'bot', label: 'be careful', note: 'The rule is one more piece of text.' },
          { from: 'shop', to: 'api', label: 'a better story', note: 'The next shopper argues more convincingly.' },
          { from: 'api', to: 'bot', label: 'chat + tools', note: 'The model weighs the story against the rule.' },
          { from: 'bot', to: 'api', label: 'refund 900', kind: 'error', note: 'This time the story wins.', tag: { bot: 'persuaded' } },
          { from: 'api', to: 'pay', label: 'pay 900', kind: 'error', note: 'The code asks nobody.', set: { pay: 'hot' } },
        ],
      },
    },
    {
      id: 'approval',
      text: 'Hold every refund in code until a person approves it',
      correct: true,
      why: 'The check is in your code, so no sentence in a chat can skip it. The code first confirms the order belongs to this shopper and the amount is not above its total, then a colleague judges it using order facts from your database. Lookups still run on their own.',
      flow: {
        label: 'A refund call is saved as a request, a colleague decides, and nothing is paid without approval',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, tone: 'hot' }, pay, { id: 'sam', label: 'Sam', sub: 'decides', x: 19, y: 9, w: 4.5, h: 2.4, kind: 'client' }],
        hops: [
          { from: 'bot', to: 'api', label: 'refund 900', kind: 'event', note: 'The model may still be persuaded to ask.' },
          { at: 'api', note: 'Code checks the order and the amount, saves a request and pays nothing.', tag: { api: 'waiting' } },
          { from: 'api', to: 'shop', label: 'a colleague checks', kind: 'response', note: 'The shopper is told what happens next.' },
          { from: 'api', to: 'sam', label: 'order facts', kind: 'data', note: 'Sam sees the stored amount and the order, with the reason marked as the model’s words.' },
          { from: 'sam', to: 'api', label: 'decline', kind: 'response', note: 'The order cannot show whether the parcel was broken. Sam declines for now and asks for a photo, so no money moves.', set: { bot: 'good' }, tag: { api: 'declined', bot: 'can only ask' } },
        ],
      },
    },
    {
      id: 'no-tools',
      text: 'Take all the tools away from the bot',
      correct: false,
      why: 'With no tools it cannot move money, which is a sensible emergency brake during an incident. But it can no longer look up an order either, so most shoppers get no real help. Only the risky action needed a gate.',
      flow: {
        label: 'Without tools the bot cannot refund and cannot answer questions about orders either',
        w: 24,
        h: 12,
        nodes: [shopper, api, bot, pay],
        hops: [
          { from: 'shop', to: 'api', label: 'where is my order?', note: 'The most common question of the day.' },
          { from: 'api', to: 'bot', label: 'chat, no tools', note: 'The model has nothing to look with.' },
          { from: 'bot', to: 'api', label: '"I cannot check"', kind: 'error', note: 'Refunds are safe, but the bot can no longer help with any order.', set: { bot: 'down' }, tag: { bot: 'no lookups' } },
          { from: 'api', to: 'shop', label: 'no help', kind: 'error', note: 'Every order question now goes to your colleagues.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shop lets a new clerk check any order, but the till will not give money back until a manager turns a key. Telling the clerk to "be careful" is not the same as the key.',
  costs:
    'Refunds can wait hours, and the chat has to be saved and resumed. Someone must approve with attention, and the payment call needs an idempotency key so a retry pays once.',
  lesson: { track: 'ai', slug: 'claude-tool-runner-approval' },
  bottleneck: 'bot',
};
