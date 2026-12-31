import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const windows: FlowNode = { id: 'win', label: 'chat windows', sub: '6,000 open', x: 0.3, y: 3.5, w: 4.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server 1', x: 12, y: 0.8, w: 5.5, h: 2, kind: 'server' };
const api2: FlowNode = { id: 'api2', label: 'API server 2', x: 12, y: 6.2, w: 5.5, h: 2, kind: 'server' };

export const allAtOnce: Scenario = {
  id: 'all-at-once',
  title: 'The deploy that will not come up',
  situation:
    'A deploy restarts both API servers, all 6,000 chat windows lose their connection, and each one tries again after exactly 1 second. A server can accept 250 new connections a second and falls over when far more arrive, after which every window waits 1 second and tries again.',
  question: 'How do you let the servers come back?',
  problem: {
    label: 'All 6,000 windows reconnect one second after the restart and both servers fall over again',
    w: 24,
    h: 9,
    nodes: [windows, api, api2],
    hops: [
      { at: ['api', 'api2'], note: 'The deploy restarts both servers, and every connection drops in the same instant.', set: { api: 'down', api2: 'down' } },
      { at: 'win', note: 'Every window starts the same 1 second timer.', tag: { win: 'wait 1 s' } },
      { from: 'win', to: ['api', 'api2'], label: '6,000 at once', note: 'The new servers get 3,000 each, when each can take 250 a second.', set: { api: 'hot', api2: 'hot' } },
      { at: ['api', 'api2'], note: 'Both fall over, and the whole round starts again.', set: { api: 'down', api2: 'down' }, tag: { api: 'down again', api2: 'down again' } },
    ],
  },
  options: [
    {
      id: 'random-wait',
      text: 'Have each window wait a random time, up to 30 seconds',
      correct: true,
      why: 'Spread over 30 seconds, 6,000 windows arrive at about 200 a second, which even one server can take. If a try fails, wait again for a random time under a growing limit, and replace servers one at a time so that not every window drops together.',
      flow: {
        label: 'Windows reconnect at random moments over 30 seconds and both servers stay up',
        w: 24,
        h: 9,
        nodes: [windows, api, api2],
        hops: [
          { at: ['api', 'api2'], note: 'The servers restart and every connection drops.', set: { api: 'down', api2: 'down' } },
          { at: 'win', note: 'Each window picks its own wait, somewhere between 0 and 30 seconds.', tag: { win: '0–30 s' } },
          { from: 'win', to: ['api', 'api2'], label: 'about 200/s', note: '6,000 divided by 30 is 200 a second, shared by two servers.', set: { api: 'active', api2: 'active' } },
          { at: ['api', 'api2'], note: 'Both stay up, and within half a minute every window is back.', set: { api: 'good', api2: 'good' }, tag: { api: '100/s', api2: '100/s' } },
        ],
      },
    },
    {
      id: 'fixed-wait',
      text: 'Have each window wait exactly 10 seconds before it retries',
      correct: false,
      why: 'A longer wait gives a server time to start before anyone knocks, which helps if it was simply not ready. But the windows still move together, so the same 6,000 arrive at once, 10 seconds later.',
      flow: {
        label: 'All windows wait 10 seconds and then arrive together as before',
        w: 24,
        h: 9,
        nodes: [windows, api, api2],
        hops: [
          { at: ['api', 'api2'], note: 'The servers restart and every connection drops.', set: { api: 'down', api2: 'down' } },
          { at: 'win', note: 'Every window starts the same 10 second timer.', tag: { win: 'wait 10 s' } },
          { from: 'win', to: ['api', 'api2'], label: '6,000 at once', note: 'The servers have started by now, and then everyone arrives in one instant.', set: { api: 'hot', api2: 'hot' } },
          { at: ['api', 'api2'], note: 'They fall over just as before, only later.', set: { api: 'down', api2: 'down' }, tag: { api: 'down again', api2: 'down again' } },
        ],
      },
    },
    {
      id: 'double-servers',
      text: 'Run four API servers instead of two to take the rush',
      correct: false,
      why: 'More servers are the answer when steady traffic is more than you can carry. Four of them accept 1,000 new connections a second, far below 6,000 in one instant, so each gets 1,500 and falls over.',
      flow: {
        label: 'Four servers each receive 1,500 connections at once and all fall over',
        w: 24,
        h: 9,
        nodes: [windows, api, api2, { id: 'api34', label: '2 new servers', x: 18.3, y: 3.5, w: 5, h: 2, kind: 'server' }],
        hops: [
          { at: ['api', 'api2', 'api34'], note: 'The deploy now restarts four servers, and every connection drops.', set: { api: 'down', api2: 'down', api34: 'down' } },
          { at: 'win', note: 'Every window still waits exactly 1 second.', tag: { win: 'wait 1 s' } },
          { from: 'win', to: ['api', 'api2', 'api34'], label: '6,000 at once', note: 'Shared by four, that is 1,500 each, against 250 a second.', set: { api: 'hot', api2: 'hot', api34: 'hot' } },
          { at: ['api', 'api2', 'api34'], note: 'All four fall over, and you now pay for twice the servers.', set: { api: 'down', api2: 'down', api34: 'down' }, tag: { api: 'down again', api2: 'down again' } },
        ],
      },
    },
  ],
  explainSimply:
    'When a shop opens its doors and the whole queue pushes in at once, the doorway jams. If each person strolls in at a moment of their own over half a minute, everyone gets through.',
  costs:
    'After a drop, a shopper can now wait up to 30 seconds for the chat to come back, 15 on average. The page should say it is reconnecting, and fetch what was missed once it is.',
  lesson: { track: 'system-design', slug: 'realtime' },
  bottleneck: 'api',
};
