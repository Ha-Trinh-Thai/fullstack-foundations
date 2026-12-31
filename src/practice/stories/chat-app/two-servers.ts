import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 0.8, w: 3.5, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 7.4, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server 1', x: 9, y: 0.8, w: 5, h: 2, kind: 'server' };
const api2: FlowNode = { id: 'api2', label: 'API server 2', x: 9, y: 7.4, w: 5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'messages', x: 19, y: 0.8, w: 4.2, h: 2, kind: 'db' };

export const twoServers: Scenario = {
  id: 'two-servers',
  title: 'Half the chats go silent',
  situation:
    'The shop added a second API server, and now about half of the chats go silent: a message shows up for the other person only after they reload the page. Both servers are healthy, each one knows only the connections it holds itself, and one staff window talks to many shoppers at once.',
  question: 'How do you get messages to the other person again?',
  problem: {
    label: 'The shopper is connected to server 1 and the staff member to server 2, so server 1 cannot reach the staff member',
    w: 24,
    h: 10.5,
    nodes: [shopper, staff, api, api2, db],
    hops: [
      { from: 'staff', to: 'api2', label: 'connect', note: 'The staff member’s connection happens to land on server 2.' },
      { from: 'shop', to: 'api', label: 'my question', note: 'The shopper’s connection is on server 1, and so is this message.' },
      { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'The message is saved, so a reload will show it.' },
      { at: 'api', note: 'Server 1 looks for the staff member among its own connections and finds nobody.', tag: { api: 'not here' } },
      { at: 'staff', note: 'Nothing arrives on the staff screen.', set: { staff: 'hot' }, tag: { staff: 'silence' } },
    ],
  },
  options: [
    {
      id: 'same-server',
      text: 'Send each person to the same server on every visit',
      correct: false,
      why: 'Sending a visitor to the same server each time (“sticky sessions”) helps when that visitor’s own requests must stay together. Here the two ends of a chat are different people, who can be stuck to different servers. A staff window talks to many shoppers, so you cannot put each pair together either.',
      flow: {
        label: 'Each person always reaches their own server, and the two servers still do not talk',
        w: 24,
        h: 10.5,
        nodes: [shopper, staff, api, api2, db],
        hops: [
          { from: 'staff', to: 'api2', label: 'always here', note: 'The staff member now lands on server 2 every time.' },
          { from: 'shop', to: 'api', label: 'always here', note: 'This shopper lands on server 1 every time.' },
          { at: 'api', note: 'Server 1 still has no connection to that staff member.', tag: { api: 'not here' } },
          { at: 'staff', note: 'The same chats now stay silent every time.', set: { staff: 'hot' }, tag: { staff: 'silence' } },
        ],
      },
    },
    {
      id: 'redis-channel',
      text: 'Have the servers pass each message on through Redis',
      correct: true,
      why: 'Each server publishes a new message to a Redis channel, and every server subscribes to it. Whichever server holds the other person’s connection then pushes the message down it. Socket.IO has a Redis adapter that does this for you, but clients that cannot use WebSockets fall back to repeated requests, and those must still reach the same server each time.',
      flow: {
        label: 'Server 1 publishes the message to Redis, server 2 receives it and pushes it to the staff member',
        w: 24,
        h: 10.5,
        nodes: [shopper, staff, api, api2, db, { id: 'redis', label: 'Redis', sub: 'pub/sub', x: 19, y: 7.4, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'shop', to: 'api', label: 'my question', note: 'The shopper writes to server 1 as before.' },
          { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'Save first, then announce.' },
          { from: 'api', to: 'redis', label: 'publish', kind: 'event', note: 'Server 1 tells Redis about the new message.' },
          { from: 'redis', to: 'api2', label: 'deliver', kind: 'event', note: 'Every subscribed server gets a copy, so server 2 does too.' },
          { from: 'api2', to: 'staff', label: 'push', kind: 'event', note: 'Server 2 holds the staff connection and sends the message down it.', set: { staff: 'good' }, tag: { staff: 'arrived' } },
        ],
      },
    },
    {
      id: 'third-server',
      text: 'Add a third API server and spread the load further',
      correct: false,
      why: 'A third server helps when the two you have are short of capacity, and these are healthy. It splits the connections three ways, so the two people in a chat share a server even less often.',
      flow: {
        label: 'With a third server the two people in a chat are on the same server even less often',
        w: 24,
        h: 10.5,
        nodes: [shopper, staff, api, api2, db, { id: 'api3', label: 'API server 3', x: 9, y: 4.1, w: 5, h: 2, kind: 'server' }],
        hops: [
          { from: 'staff', to: 'api3', label: 'connect', note: 'The staff member may now land on the new server.' },
          { from: 'shop', to: 'api', label: 'my question', note: 'The shopper is on server 1.' },
          { at: 'api', note: 'Server 1 cannot reach server 3’s connections any better than server 2’s.', tag: { api: 'not here' } },
          { at: 'staff', note: 'With random placement, about 2 chats in 3 are now split.', set: { staff: 'hot' }, tag: { staff: 'two thirds silent' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two receptionists can each only shout to the people in their own room. Give them a shared loudspeaker, and whatever one hears is heard in both rooms.',
  costs:
    'Redis is one more thing to run, and every server now handles every message. It keeps no copy: a server cut off from Redis for a moment is never sent those messages again, though they are still in Postgres.',
  lesson: { track: 'frameworks', slug: 'ex-realtime' },
  bottleneck: 'staff',
};
