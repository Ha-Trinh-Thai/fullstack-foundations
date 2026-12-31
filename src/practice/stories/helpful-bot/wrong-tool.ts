import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4.3, w: 4.5, h: 2.4, kind: 'client' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'support bot', x: 9, y: 4.3, w: 4.5, h: 2.4, kind: 'external' };
const info: FlowNode = { id: 'info', label: 'order_info', sub: '"Gets order info"', x: 18.5, y: 0.4, w: 5, h: 2.4, kind: 'worker' };
const data: FlowNode = { id: 'data', label: 'order_data', sub: '"Gets order info"', x: 18.5, y: 8.3, w: 5, h: 2.4, kind: 'worker' };

export const wrongTool: Scenario = {
  id: 'wrong-tool',
  title: 'Asked about money, told about a parcel',
  situation:
    'A shopper asks "has my money come back?" and the bot replies with where the parcel is. It has two tools, `order_info` for deliveries and `order_data` for refunds, and both carry the same text for the model: "Gets order info".',
  question: 'The bot often reaches for the wrong tool. What do you change?',
  problem: {
    label: 'Two tools with the same description, and the model calls the delivery one for a refund question',
    w: 24,
    h: 11,
    nodes: [shopper, bot, info, data],
    hops: [
      { from: 'shop', to: 'bot', label: 'money back?', note: 'A question about a refund.' },
      { at: ['info', 'data'], note: 'The model sees names and descriptions, never your code. Here they look alike.' },
      { from: 'bot', to: 'info', label: 'order 42', kind: 'error', note: 'It has to guess, and picks the delivery tool.', set: { bot: 'hot' }, tag: { bot: 'guessed' } },
      { from: 'bot', to: 'shop', label: '"it has shipped"', kind: 'error', note: 'The shopper learns nothing about the money.' },
    ],
  },
  options: [
    {
      id: 'strict-mode',
      text: 'Turn on strict mode so each call follows the schema',
      correct: false,
      why: 'Strict mode (`strict: true`) is worth having: it makes the input of a call match your schema, so a number does not arrive as text. It does not decide which tool is the right one.',
      flow: {
        label: 'The call is perfectly formed and still goes to the delivery tool',
        w: 24,
        h: 11,
        nodes: [shopper, bot, info, data],
        hops: [
          { from: 'shop', to: 'bot', label: 'money back?', note: 'The same question.' },
          { from: 'bot', to: 'info', label: 'order_id: 42', kind: 'error', note: 'The input now has the right type, sent to the wrong tool.', set: { bot: 'hot' }, tag: { info: 'valid input' } },
          { from: 'bot', to: 'shop', label: '"it has shipped"', kind: 'error', note: 'The answer is as useless as before.' },
        ],
      },
    },
    {
      id: 'describe',
      text: 'Describe what each tool returns and when to use it',
      correct: true,
      why: 'The description is the model’s main guide to choosing. Say what each tool returns, which questions belong to it, and which belong to the other. The model can still choose wrongly, so try real questions on it, and keep checking in code that the order is this shopper’s.',
      flow: {
        label: 'Clear descriptions send the refund question to the refund tool',
        w: 24,
        h: 11,
        nodes: [shopper, bot, { ...info, sub: 'parcel, dates' }, { ...data, sub: 'refunds, money' }],
        hops: [
          { from: 'shop', to: 'bot', label: 'money back?', note: 'The same question.' },
          { at: ['info', 'data'], note: 'One says it is for parcels and not money. The other names refunds and "money back".' },
          { from: 'bot', to: 'data', label: 'order 42', kind: 'event', note: 'The question now has one obvious home.' },
          { from: 'data', to: 'bot', label: 'refund state', kind: 'response', note: 'The tool returns what was asked about.' },
          { from: 'bot', to: 'shop', label: '"refunded"', kind: 'response', note: 'The shopper hears about the money.', set: { bot: 'good' } },
        ],
      },
    },
    {
      id: 'keyword-route',
      text: 'Pick the tool in code by words such as "refund"',
      correct: false,
      why: 'A word rule is predictable and can suit a few fixed commands. People ask in endless ways: "has my money come back?" never says refund, so it slips past the rule.',
      flow: {
        label: 'The rule looks for the word refund, misses the question and the delivery tool is used',
        w: 24,
        h: 11,
        nodes: [shopper, bot, info, data],
        hops: [
          { from: 'shop', to: 'bot', label: 'money back?', note: 'The message does not contain the word the rule looks for.' },
          { at: 'bot', note: 'No rule fires, so the choice is left to the same guess as before.', tag: { bot: 'no match' } },
          { from: 'bot', to: 'info', label: 'order 42', kind: 'error', note: 'The delivery tool is called again.', set: { bot: 'hot' } },
          { from: 'bot', to: 'shop', label: '"it has shipped"', kind: 'error', note: 'Every new wording needs another rule.' },
        ],
      },
    },
  ],
  explainSimply:
    'Two drawers both labelled "papers" mean you open one at random. Write "parcels" on one and "money back" on the other, and you go to the right drawer almost every time.',
  costs:
    'Longer descriptions are sent with every request, so they cost tokens. They must be kept true when a tool changes.',
  lesson: { track: 'ai', slug: 'claude-defining-tools' },
  bottleneck: 'bot',
};
