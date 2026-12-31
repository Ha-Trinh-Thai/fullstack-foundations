import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 0.8, w: 3.5, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 6, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'messages', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const alwaysAsking: Scenario = {
  id: 'always-asking',
  title: 'A busy chat that is still slow',
  situation:
    'The support chat is popular: 3,000 chat windows are open, and each asks the API “anything new?” every 3 seconds. 97 in 100 answers are empty, the API server is full, and replies that should show within a second arrive late.',
  question: 'Replies must show within a second. What do you change?',
  problem: {
    label: 'Thousands of chat windows keep asking for news, the API is full and a reply reaches the shopper late',
    w: 24,
    h: 9,
    nodes: [shopper, staff, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'anything new?', note: 'Every open window asks this every 3 seconds.' },
      { from: 'staff', to: 'api', label: 'anything new?', note: 'Staff windows ask too. 3,000 windows divided by 3 seconds is 1,000 requests a second.', set: { api: 'hot' }, tag: { api: '1,000 req/s' } },
      { from: 'api', to: 'db', label: 'look for new', kind: 'data', note: 'Each question is a full request with a database query.' },
      { from: 'api', to: 'shop', label: 'nothing', kind: 'response', note: '97 times in 100 the answer is empty, and the server did the work anyway.' },
      { at: 'shop', note: 'A reply written just after one question waits for the next, and then waits its turn at the full server.', set: { shop: 'hot' }, tag: { shop: 'reply late' } },
    ],
  },
  options: [
    {
      id: 'ask-less',
      text: 'Have each window ask only once every 10 seconds',
      correct: false,
      why: 'Asking less often is a quick way to take load off a server in trouble: here it falls from 1,000 to 300 requests a second. But a reply can now wait 10 seconds for the next question, and it has to show within one.',
      flow: {
        label: 'Windows ask every 10 seconds, the server is calmer but replies wait much longer',
        w: 24,
        h: 9,
        nodes: [shopper, staff, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'shop', to: 'api', label: 'anything new?', note: 'Each window now waits 10 seconds between questions.', set: { api: 'normal' }, tag: { api: '300 req/s' } },
          { from: 'api', to: 'shop', label: 'nothing', kind: 'response', note: 'Most answers are still empty.' },
          { from: 'staff', to: 'api', label: 'reply', note: 'A staff member answers just after that.' },
          { at: 'shop', note: 'The reply sits on the server until the shopper’s window asks again, up to 10 seconds later.', set: { shop: 'hot' }, tag: { shop: '10 s wait' } },
        ],
      },
    },
    {
      id: 'more-servers',
      text: 'Add two more API servers to share out the requests',
      correct: false,
      why: 'More servers help when there is real work to share, and they would stop this one being full. But most of that work is answering “nothing”, and a reply can still wait up to 3 seconds for the next question.',
      flow: {
        label: 'Extra servers share the empty questions, and a reply still waits for the next one',
        w: 24,
        h: 10,
        nodes: [shopper, staff, { ...api, tone: 'hot' }, db, { id: 'api2', label: '2 new servers', x: 10, y: 7.4, w: 4.5, h: 2, kind: 'server' }],
        hops: [
          { from: 'shop', to: 'api', label: 'anything new?', note: 'The same questions are now shared by three servers.', set: { api: 'normal' }, tag: { api: '333 req/s' } },
          { from: 'staff', to: 'api2', label: 'anything new?', note: 'The new servers spend their time on empty answers too.', tag: { api2: 'mostly empty' } },
          { from: 'staff', to: 'api', label: 'reply', note: 'A staff member answers.' },
          { at: 'shop', note: 'The shopper still learns of it only at the next question, up to 3 seconds later.', set: { shop: 'hot' }, tag: { shop: '3 s wait' } },
        ],
      },
    },
    {
      id: 'open-connection',
      text: 'Keep one connection open and push replies down it',
      correct: true,
      why: 'With a `WebSocket`, each window connects once and the server sends a message the moment it exists. The empty questions disappear, and a reply no longer waits for a timer. 3,000 open connections are well within what one server can hold.',
      flow: {
        label: 'Each window holds one open connection and the server pushes the reply at once',
        w: 24,
        h: 9,
        nodes: [shopper, staff, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'shop', to: 'api', label: 'connect once', note: 'The window opens a `WebSocket` and keeps it open.' },
          { from: 'staff', to: 'api', label: 'reply', note: 'Staff send over their own open connection.', set: { api: 'good' }, tag: { api: 'no empty asks' } },
          { from: 'api', to: 'db', label: 'save reply', kind: 'data', note: 'The reply is saved first, as before.' },
          { from: 'api', to: 'shop', label: 'push reply', kind: 'event', note: 'The server sends it down the shopper’s connection without being asked.', set: { shop: 'good' }, tag: { shop: 'under 1 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'Waiting for a parcel, you could walk to the door every few seconds to check. A doorbell is better: you do nothing until it rings, and you hear it at once.',
  costs:
    'The server now holds thousands of open connections, which takes memory and a list of who is on each one. A connection can also drop, so the code has to watch it and open it again.',
  lesson: { track: 'system-design', slug: 'realtime' },
  bottleneck: 'shop',
};
