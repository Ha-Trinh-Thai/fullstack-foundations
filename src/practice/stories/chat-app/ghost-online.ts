import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper phone', x: 0.3, y: 0.8, w: 4.2, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 6, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'who is online', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const ghostOnline: Scenario = {
  id: 'ghost-online',
  title: 'Online for six hours',
  situation:
    'The API marks a shopper online when the chat connects and offline when a goodbye message arrives. A phone that runs out of battery or loses signal sends no goodbye, so staff see “online” for hours and wait for answers, while other shoppers, some abroad, chat all night.',
  question: 'How should the chat decide who is online?',
  problem: {
    label: 'A phone dies without saying goodbye and staff still see the shopper as online',
    w: 24,
    h: 9,
    nodes: [shopper, staff, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'connect', note: 'The shopper opens the chat.' },
      { from: 'api', to: 'db', label: 'set online', kind: 'data', note: 'The API records that this person is online.' },
      { at: 'shop', note: 'The battery runs out. A dead phone cannot send anything.', set: { shop: 'down' }, tag: { shop: 'battery dead' } },
      { at: 'db', note: 'No goodbye arrives, so nothing ever changes the record.', tag: { db: 'online' } },
      { from: 'api', to: 'staff', label: 'online', kind: 'response', note: 'Six hours later staff are still told the shopper is there.', set: { staff: 'hot' }, tag: { staff: 'waiting' } },
    ],
  },
  options: [
    {
      id: 'log-out',
      text: 'Ask people to press Log out when they have finished',
      correct: false,
      why: 'A Log out button is right for ending a session on purpose, above all on a shared computer. A dead or unreachable phone cannot send that either, and many people will not press it anyway.',
      flow: {
        label: 'A dead phone cannot press Log out either, so the shopper still looks online',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { from: 'shop', to: 'api', label: 'connect', note: 'The page now shows a Log out button and asks people to use it.' },
          { at: 'shop', note: 'The battery runs out before anyone presses anything.', set: { shop: 'down' }, tag: { shop: 'battery dead' } },
          { at: 'db', note: 'The record still says online.', tag: { db: 'online' } },
          { from: 'api', to: 'staff', label: 'online', kind: 'response', note: 'Staff wait as before.', set: { staff: 'hot' }, tag: { staff: 'waiting' } },
        ],
      },
    },
    {
      id: 'midnight-reset',
      text: 'Mark everyone offline each night at midnight',
      correct: false,
      why: 'A nightly clean-up stops old records piling up from one day to the next. A phone that dies in the morning still looks online all day, and the shoppers who really are chatting at midnight are shown as gone.',
      flow: {
        label: 'A dead phone looks online all day and real chatters are marked offline at midnight',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { at: 'shop', note: 'The battery runs out at 9 in the morning.', set: { shop: 'down' }, tag: { shop: 'battery dead' } },
          { from: 'api', to: 'staff', label: 'online', kind: 'response', note: 'All day, staff are told the shopper is there.', set: { staff: 'hot' }, tag: { staff: 'waiting' } },
          { from: 'api', to: 'db', label: 'all offline', kind: 'data', note: 'At midnight every record is cleared, including people in the middle of a chat.' },
          { from: 'api', to: 'staff', label: 'all offline', kind: 'response', note: 'The list is now wrong in the other direction.', tag: { staff: 'wrong again' } },
        ],
      },
    },
    {
      id: 'expiring-pings',
      text: 'Count them online only while pings keep arriving',
      correct: true,
      why: 'The page sends a small ping every 30 seconds, and the server keeps an entry that expires after 90 seconds, for instance a Redis key with a time limit. Silence now means offline, whatever the reason, with no goodbye needed. A goodbye, when it does arrive, can still remove the entry at once.',
      flow: {
        label: 'Pings keep an entry alive, and when they stop the entry expires and staff see offline',
        w: 24,
        h: 10,
        nodes: [shopper, staff, api, db, { id: 'redis', label: 'Redis', sub: 'expiring keys', x: 19, y: 7.5, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'shop', to: 'api', label: 'ping', note: 'Every 30 seconds the page says it is still there.' },
          { from: 'api', to: 'redis', label: 'keep 90 s', kind: 'data', note: 'Each ping restarts a 90 second timer on the entry.' },
          { at: 'shop', note: 'The battery runs out, and the pings stop.', set: { shop: 'down' }, tag: { shop: 'battery dead' } },
          { at: 'redis', note: 'Three pings are missed and the entry expires by itself.', tag: { redis: 'expired' } },
          { from: 'api', to: 'staff', label: 'offline', kind: 'response', note: 'The staff page asks again every few seconds, so it shows the truth about 90 seconds after the last ping.', set: { staff: 'good' }, tag: { staff: 'offline' } },
        ],
      },
    },
  ],
  explainSimply:
    'A night guard radios in every half hour. Nobody waits for him to announce that he has fainted: if the calls stop, you know something is up.',
  costs:
    'The pings are steady extra traffic, and a dead phone still looks online for up to 90 seconds. A phone may pause a page in the background, so a shopper can show as offline while a notification would still reach them.',
  lesson: { track: 'system-design', slug: 'service-discovery' },
  bottleneck: 'staff',
};
