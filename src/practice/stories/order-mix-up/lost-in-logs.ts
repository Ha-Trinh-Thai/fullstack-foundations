import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const one: FlowNode = { id: 'one', label: 'API server 1', x: 0.3, y: 1, w: 4.5, kind: 'server' };
const two: FlowNode = { id: 'two', label: 'API server 2', x: 0.3, y: 6.5, w: 4.5, kind: 'server' };
const logs: FlowNode = { id: 'logs', label: 'log search', x: 11, y: 3.5, w: 4.5, kind: 'db' };
const you: FlowNode = { id: 'you', label: 'you', x: 20, y: 3.5, w: 3.5, kind: 'client' };

export const lostInLogs: Scenario = {
  id: 'lost-in-logs',
  title: 'A needle in the log',
  situation:
    'A shopper says her order failed at about 14:05, and nobody can tell why. Two servers send 400 lines a second to one search tool, each with a time, a server name and a message. Each server works on dozens of orders at once, so a "payment timed out" line could belong to any of them.',
  question: 'What change lets you follow one failed order next time?',
  problem: {
    label: 'Lines from many requests on two servers are mixed, so one order cannot be followed',
    w: 24,
    h: 10,
    nodes: [one, two, logs, you],
    hops: [
      { from: 'one', to: 'logs', label: 'mixed lines', kind: 'data', note: 'Server 1 writes about many orders at once.' },
      { from: 'two', to: 'logs', label: 'mixed lines', kind: 'data', note: 'Server 2 does the same.', tag: { logs: '400 a second' } },
      { from: 'you', to: 'logs', label: 'around 14:05?', note: 'One minute holds 24,000 lines.' },
      { from: 'logs', to: 'you', label: 'many timeouts', kind: 'error', note: 'Several lines say something timed out, and none can be tied to her.', set: { logs: 'hot' }, tag: { you: 'which one?' } },
    ],
  },
  options: [
    {
      id: 'more-detail',
      text: 'Log every step in far more detail, with exact timings',
      correct: false,
      why: 'Extra detail can help once you know which lines to read, for example to find a slow step. Here the trouble is that lines cannot be grouped. More of them makes the pile bigger.',
      flow: {
        label: 'The servers write much more, and the lines are still mixed',
        w: 24,
        h: 10,
        nodes: [one, two, { ...logs, tone: 'hot' }, you],
        hops: [
          { from: 'one', to: 'logs', label: 'many more lines', kind: 'data', note: 'Every step now writes a long line.' },
          { from: 'two', to: 'logs', label: 'many more lines', kind: 'data', note: 'The flood grows.', tag: { logs: 'even more' } },
          { from: 'you', to: 'logs', label: 'around 14:05?', note: 'You search the same minute.' },
          { from: 'logs', to: 'you', label: 'more lines', kind: 'error', note: 'More to read, and still no way to group it.', tag: { you: 'still lost' } },
        ],
      },
    },
    {
      id: 'keep-longer',
      text: 'Keep all log lines for 90 days instead of only for 7',
      correct: false,
      why: 'Longer storage helps when complaints arrive weeks later. This one is from today and the lines are all there. You just cannot tell which ones are hers.',
      flow: {
        label: 'Old lines are kept longer, but today’s lines are no easier to group',
        w: 24,
        h: 10,
        nodes: [one, two, { ...logs, tone: 'hot' }, you],
        hops: [
          { at: 'logs', note: 'The tool now keeps 90 days, and costs more.', tag: { logs: '90 days' } },
          { from: 'one', to: 'logs', label: 'mixed lines', kind: 'data', note: 'What is written has not changed.' },
          { from: 'you', to: 'logs', label: 'around 14:05?', note: 'You search today’s minute.' },
          { from: 'logs', to: 'you', label: 'many timeouts', kind: 'error', note: 'The same puzzle as before.', tag: { you: 'still lost' } },
        ],
      },
    },
    {
      id: 'request-id',
      text: 'Give each request an id and print it on all its lines',
      correct: true,
      why: 'One search for that id returns everything that request did, on whichever server. Create it in one middleware, pass it to the logger, and send it back in an `X-Request-Id` header so an error screen can show it. It only helps for requests logged from now on.',
      flow: {
        label: 'Every line carries its request id, so one search shows one order’s story',
        w: 24,
        h: 10,
        nodes: [one, two, { ...logs, tone: 'hot' }, you],
        hops: [
          { at: 'one', note: 'As a request arrives, the server gives it an id that all its log lines carry.', tag: { one: 'id 7c1e' } },
          { from: 'one', to: 'logs', label: 'lines, id 7c1e', kind: 'data', note: 'The lines are still mixed in time, but now each is labelled.' },
          { from: 'you', to: 'logs', label: 'id 7c1e', note: 'Support reads the id from the shopper’s error screen, and you search for it.', tag: { you: 'one filter' } },
          { from: 'logs', to: 'you', label: 'her lines only', kind: 'response', note: 'Her request reads from start to failure.', set: { logs: 'good' }, tag: { logs: 'grouped' } },
        ],
      },
    },
  ],
  explainSimply:
    'A busy kitchen shouts "burnt!" and nobody knows whose dinner it was. Put the table number on every note, and one glance collects everything about table 7.',
  costs:
    'The id has to be passed to code far from the request and on to other services, or their lines stay unlabelled. Lines get a little bigger, and an id sent in by a caller must be checked before you trust it.',
  lesson: { track: 'backend', slug: 'logging' },
  bottleneck: 'logs',
};
