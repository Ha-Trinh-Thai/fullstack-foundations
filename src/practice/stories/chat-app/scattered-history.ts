import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4.3, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 8, y: 4.3, w: 4.5, h: 2, kind: 'server' };
const one: FlowNode = { id: 'one', label: 'database 1', x: 18.5, y: 0.5, w: 4.8, h: 2, kind: 'db' };
const two: FlowNode = { id: 'two', label: 'database 2', x: 18.5, y: 4.3, w: 4.8, h: 2, kind: 'db' };
const rest: FlowNode = { id: 'rest', label: 'databases 3–8', x: 18.5, y: 8.1, w: 4.8, h: 2, kind: 'db' };

export const scatteredHistory: Scenario = {
  id: 'scattered-history',
  title: 'One chat in eight places',
  situation:
    'Messages grew too many to write to one database, so they are split over 8 Postgres databases, picked by who sent each one. Opening a chat therefore queries all 8 at once, although each is indexed by chat, and with 200 chats opened a second that is 1,600 queries and a slow wait for the last answer.',
  question: 'How do you make opening a chat cheap again?',
  problem: {
    label: 'Opening one chat queries all eight databases and waits for the slowest',
    w: 24,
    h: 10.6,
    nodes: [shopper, api, one, two, rest],
    hops: [
      { from: 'shop', to: 'api', label: 'open chat 57', note: 'The chat holds messages from the shopper and from several staff.' },
      { from: 'api', to: ['one', 'two', 'rest'], label: 'chat 57?', kind: 'data', note: 'Any sender’s messages may be anywhere, so all 8 are asked.', tag: { api: '8 queries' } },
      { from: 'rest', to: 'api', label: 'last answer', kind: 'response', note: 'The page cannot be built until the slowest database replies.', set: { api: 'hot' } },
      { from: 'api', to: 'shop', label: 'history', kind: 'response', note: 'The server merges the answers by message number and replies late.', tag: { shop: 'slow' } },
    ],
  },
  options: [
    {
      id: 'sixteen',
      text: 'Add 8 more databases, so that each one holds less',
      correct: false,
      why: 'More databases help when each one is out of disk or cannot keep up with writes. Here one chat would be scattered over 16 of them, so each open costs 16 queries and has more chances to hit a slow one.',
      flow: {
        label: 'With sixteen databases each open asks twice as many of them',
        w: 24,
        h: 10.6,
        nodes: [shopper, api, one, two, rest, { id: 'more', label: '8 new ones', x: 10.5, y: 8.1, w: 4.5, h: 2, kind: 'db' }],
        hops: [
          { from: 'shop', to: 'api', label: 'open chat 57', note: 'Messages are still placed by sender.' },
          { from: 'api', to: ['one', 'two', 'rest', 'more'], label: 'chat 57?', kind: 'data', note: 'All 16 have to be asked now.', tag: { api: '16 queries' } },
          { from: 'more', to: 'api', label: 'last answer', kind: 'response', note: 'The page still waits for whichever is slowest.', set: { api: 'hot' } },
          { from: 'api', to: 'shop', label: 'history', kind: 'response', note: 'Opening is no faster, and the query load has doubled.', tag: { shop: 'slow' } },
        ],
      },
    },
    {
      id: 'by-chat',
      text: 'Keep all messages of one chat in one database',
      correct: true,
      why: 'Pick the database from the chat id rather than the sender. Opening chat 57 then means one indexed query to one database, and 200 opens a second cost 200 queries. The split still spreads writes, because there are many chats.',
      flow: {
        label: 'The chat id picks one database, which returns the whole history',
        w: 24,
        h: 10.6,
        nodes: [shopper, api, one, two, rest],
        hops: [
          { from: 'shop', to: 'api', label: 'open chat 57', note: 'The same chat is opened.' },
          { at: 'api', note: 'The server works out from the number 57 where this chat lives.', tag: { api: '1 query' } },
          { from: 'api', to: 'two', label: 'chat 57?', kind: 'data', note: 'Only that database is asked, and its messages are already in one place.' },
          { from: 'two', to: 'api', label: 'history', kind: 'response', note: 'There is nothing to merge and nobody else to wait for.', set: { api: 'good' } },
          { from: 'api', to: 'shop', label: 'history', kind: 'response', note: 'The chat opens quickly.', tag: { shop: 'quick' } },
        ],
      },
    },
    {
      id: 'read-copies-each',
      text: 'Give every one of the 8 databases a read copy',
      correct: false,
      why: 'Read copies share the reading, so each server would handle about half as many queries. Every open still asks 8 places and waits for the slowest, and you now run 16 servers.',
      flow: {
        label: 'Read copies share the queries but every open still asks eight databases',
        w: 24,
        h: 10.6,
        nodes: [shopper, api, one, two, rest, { id: 'copies', label: '8 read copies', x: 10.5, y: 8.1, w: 4.5, h: 2, kind: 'db' }],
        hops: [
          { from: 'shop', to: 'api', label: 'open chat 57', note: 'The same chat is opened.' },
          { from: 'api', to: ['one', 'two', 'rest', 'copies'], label: 'chat 57?', kind: 'data', note: 'The 8 queries are shared between originals and copies.', tag: { api: '8 queries' } },
          { from: 'copies', to: 'api', label: 'last answer', kind: 'response', note: 'One slow reply among the 8 still holds up the page.', set: { api: 'hot' } },
          { from: 'api', to: 'shop', label: 'history', kind: 'response', note: 'The same work is spread over more machines.', tag: { shop: 'slow' } },
        ],
      },
    },
  ],
  explainSimply:
    'Filing letters by who wrote them means searching eight cabinets to follow one conversation. File them by conversation and you open one drawer.',
  costs:
    'The existing messages have to be moved, carefully, while the chat runs. Questions about one person, such as everything they ever wrote, now ask all 8, and a very busy group chat loads its one database more than the others.',
  lesson: { track: 'system-design', slug: 'sharding' },
  bottleneck: 'api',
};
