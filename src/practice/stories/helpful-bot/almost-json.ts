import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'shop API', x: 0.3, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'sorts messages', x: 9.5, y: 0.4, w: 4.5, h: 2.4, kind: 'external' };
const parser: FlowNode = { id: 'parse', label: 'parser', sub: 'reads the reply', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'worker' };

export const almostJson: Scenario = {
  id: 'almost-json',
  title: 'One reply in fifty',
  situation:
    'A separate request asks the model to sort each customer message, and the prompt says "answer in JSON with `topic` and `orderId`". About 1 reply in 50 has a sentence or a code fence around the object, or names a key `order_id`, and the code breaks.',
  question: 'Your code cannot rely on the shape of the reply. What do you change?',
  problem: {
    label: 'The reply wraps the object in a sentence and the parser fails',
    w: 24,
    h: 9,
    nodes: [api, bot, parser],
    hops: [
      { from: 'api', to: 'bot', label: 'answer in JSON', note: 'The only rule about the shape is a sentence in the prompt.' },
      { from: 'bot', to: 'api', label: '"Here it is: …"', kind: 'response', note: 'The reply is ordinary text, so words can come before the object.' },
      { from: 'api', to: 'parse', label: 'whole text', kind: 'data', note: 'The code hopes it is pure JSON.' },
      { at: 'parse', note: 'It is not, so parsing throws and this message is never sorted.', set: { parse: 'down' }, tag: { parse: 'throws' } },
    ],
  },
  options: [
    {
      id: 'shout',
      text: 'Write "ONLY JSON, NOTHING ELSE" in the prompt',
      correct: false,
      why: 'A firmer prompt does lower how often extra words appear, and it costs nothing. It only steers, though: nothing stops the next odd reply, and at thousands of messages a small rate still breaks your code.',
      flow: {
        label: 'A firmer prompt gives fewer bad replies but some still break the parser',
        w: 24,
        h: 9,
        nodes: [api, bot, { ...parser, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'bot', label: 'ONLY JSON', note: 'The same rule, written louder.' },
          { from: 'bot', to: 'api', label: 'clean object', kind: 'response', note: 'Most replies were already fine, and these still are.' },
          { from: 'bot', to: 'api', label: 'order_id: 42', kind: 'error', note: 'Then one has the wrong key again.', tag: { api: 'rarer' } },
          { from: 'api', to: 'parse', label: 'wrong key', kind: 'error', note: 'The code finds no `orderId`.', set: { parse: 'down' } },
        ],
      },
    },
    {
      id: 'cut-braces',
      text: 'Cut out the text from the first brace to the last',
      correct: false,
      why: 'This rescues a reply with a friendly sentence or a code fence around a good object, and many teams start here. It cannot rename `order_id` or add a missing key, so part of the failures remain.',
      flow: {
        label: 'Cutting out the braces removes the extra words but keeps a wrong key',
        w: 24,
        h: 9,
        nodes: [api, bot, { ...parser, tone: 'hot' }],
        hops: [
          { from: 'bot', to: 'api', label: 'words + object', kind: 'response', note: 'A sentence comes before the object.' },
          { from: 'api', to: 'parse', label: 'object only', kind: 'data', note: 'The cut removes it, and this one works.' },
          { from: 'bot', to: 'api', label: 'order_id: 42', kind: 'error', note: 'Another reply uses a different key name.' },
          { from: 'api', to: 'parse', label: 'no orderId', kind: 'error', note: 'It parses, but the code reads an empty value.', set: { parse: 'down' }, tag: { parse: 'no number' } },
        ],
      },
    },
    {
      id: 'schema',
      text: 'Send a JSON schema that the reply has to follow',
      correct: true,
      why: 'Put the schema in `output_config.format` and the API constrains the reply text to it: these keys, these types, no introduction. It fixes the shape, not the truth, so still check that the order exists and is theirs. A refusal or a reply cut short can still miss it, so catch a failed parse.',
      flow: {
        label: 'The request carries a schema, the reply follows it and the code then checks the value',
        w: 24,
        h: 9,
        nodes: [api, bot, { ...parser, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'bot', label: 'message + schema', note: 'The shape is now part of the request, not a wish in the prompt.' },
          { from: 'bot', to: 'api', label: 'matching object', kind: 'response', note: 'Text that would break the schema is ruled out as the reply is written.' },
          { from: 'api', to: 'parse', label: 'object only', kind: 'data', note: 'The parser gets the keys it expects.', set: { parse: 'good' } },
          { at: 'api', note: 'The code still looks the order up for the signed-in customer before using the number.', tag: { api: 'check order' } },
        ],
      },
    },
  ],
  explainSimply:
    'Asking a colleague to "write it neatly" gets you all sorts of notes. Handing them a printed form with two boxes gets the same layout every time, though you still check what they wrote in the boxes.',
  costs:
    'The schema supports only part of JSON Schema, so some rules, such as text length, stay in your code. Let `orderId` be `null`, or the model may make one up when a message names no order. Change the schema together with the code that reads it.',
  lesson: { track: 'ai', slug: 'claude-structured-outputs' },
  bottleneck: 'parse',
};
