import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'readers', x: 0.3, y: 5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 8, y: 5, w: 4, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'feed store', sub: 'in memory', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const posts: FlowNode = { id: 'posts', label: 'posts table', sub: 'Postgres', x: 19, y: 9.5, w: 4.5, h: 2, kind: 'db' };
const workers: FlowNode = { id: 'w', label: 'workers', x: 8, y: 9.5, w: 4, h: 2, kind: 'worker' };
const spare: FlowNode = { id: 'spare', label: 'standby store', sub: 'own power', x: 19, y: 5, w: 4.5, h: 2, kind: 'db' };
const nodes = [reader, api, store, posts, workers];

export const lostStore: Scenario = {
  id: 'lost-store',
  title: 'The night the lists were gone',
  situation:
    'The ready-made feed lists have moved into one in-memory store, whose machine lost power last night when the store was 40% full and came back empty. Workers rebuilt every list from the posts table at once, with Postgres 100% busy, and the community page was down for 50 minutes. The team says losing that machine must cost about a minute, not an hour.',
  question: 'What do you change before it happens again?',
  problem: {
    label: 'The only feed store comes back empty and every list is rebuilt from Postgres at once',
    w: 24,
    h: 12,
    nodes,
    hops: [
      { at: 'store', note: 'The machine loses power. The only copy of the lists goes with it.', set: { store: 'down' }, tag: { store: 'empty' } },
      { from: 'w', to: 'posts', label: 'rebuild all', kind: 'data', note: 'Every reader’s list has to be worked out again, all at once.', set: { posts: 'hot' }, tag: { posts: '100% busy' } },
      { from: 'w', to: 'store', label: 'refill lists', kind: 'data', note: 'The lists return only as fast as Postgres can answer.' },
      { from: 'reader', to: 'api', label: 'open feed', note: 'Readers keep trying.' },
      { from: 'api', to: 'reader', label: 'page down', kind: 'error', note: 'This goes on for 50 minutes.', set: { reader: 'hot' } },
    ],
  },
  options: [
    {
      id: 'standby',
      text: 'Keep a second store in step, ready to take over',
      correct: true,
      why: 'Run a standby store on another machine with its own power supply, send it every change, and let it take over when health checks fail, typically within about a minute. Nothing has to be rebuilt first. A machine that comes back empty must rejoin as the standby, or it could overwrite the good copy with nothing.',
      flow: {
        label: 'A standby holds the same lists and takes over when the main store dies',
        w: 24,
        h: 12,
        nodes: [...nodes, spare],
        hops: [
          { from: 'store', to: 'spare', label: 'copy changes', kind: 'data', note: 'All the while, the standby follows every change.' },
          { at: 'store', note: 'The same power cut happens.', set: { store: 'down' } },
          { at: 'spare', note: 'Health checks fail, and the standby is promoted.', set: { spare: 'active' }, tag: { spare: 'now main' } },
          { from: 'api', to: 'spare', label: 'read lists', kind: 'data', note: 'The lists are already there.' },
          { from: 'api', to: 'reader', label: 'feed', kind: 'response', note: 'The break lasts about a minute.', set: { reader: 'good' }, tag: { reader: 'back' } },
        ],
      },
    },
    {
      id: 'more-memory',
      text: 'Move the store to a machine with much more memory',
      correct: false,
      why: 'More memory helps a store that is running out of room and dropping lists. This one was 40% full. A bigger machine loses its memory in a power cut just the same, and there is still only one.',
      flow: {
        label: 'A bigger machine is still the only one, and loses everything in the same way',
        w: 24,
        h: 12,
        nodes,
        hops: [
          { at: 'store', note: 'The store now has plenty of free room.', tag: { store: 'bigger' } },
          { at: 'store', note: 'Then this machine loses power too.', set: { store: 'down' }, tag: { store: 'empty' } },
          { from: 'w', to: 'posts', label: 'rebuild all', kind: 'data', note: 'The same rebuild starts again.', set: { posts: 'hot' } },
          { from: 'api', to: 'reader', label: 'page down', kind: 'error', note: 'Readers wait about as long as before.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'more-rebuilders',
      text: 'Have three times as many workers ready to rebuild',
      correct: false,
      why: 'More workers speed up a rebuild when the workers are the slow part. Here Postgres was already 100% busy answering them. Extra workers only wait longer for the same database.',
      flow: {
        label: 'More workers queue up at a database that is already fully busy',
        w: 24,
        h: 12,
        nodes: nodes.map((n) => (n.id === 'w' ? { ...n, label: '3x workers' } : n)),
        hops: [
          { at: 'store', note: 'The machine loses power again.', set: { store: 'down' }, tag: { store: 'empty' } },
          { from: 'w', to: 'posts', label: 'rebuild all', kind: 'data', note: 'Three times as many workers ask at once.', set: { posts: 'hot' }, tag: { posts: '100% busy' } },
          { from: 'w', to: 'store', label: 'refill lists', kind: 'data', note: 'Postgres cannot answer any faster.' },
          { from: 'api', to: 'reader', label: 'page down', kind: 'error', note: 'The outage is no shorter.', set: { reader: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'A café has one till with the only record of every open bill, and if it breaks, staff must work them all out again from the order slips. A second till that records everything as it happens lets them carry straight on.',
  costs:
    'You pay for a second machine that mostly waits, and you must rehearse the switch or it may fail on the night. The copy can trail by a few seconds, so the newest entries may be lost. It does not help if a bug wipes the lists, because the wipe is copied too, so a way to rebuild is still needed.',
  lesson: { track: 'system-design', slug: 'redundancy' },
  bottleneck: 'reader',
};
