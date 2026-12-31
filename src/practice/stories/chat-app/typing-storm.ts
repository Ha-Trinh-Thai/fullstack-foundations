import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 0.8, w: 3.5, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 6, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'one primary', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const typingStorm: Scenario = {
  id: 'typing-storm',
  title: 'A row for every key',
  situation:
    'To show “… is typing”, the chat window sends an event for every key press, and the API inserts each one as a row in Postgres that nothing ever reads. These rows are 400 of the database’s 500 writes a second, and saving real messages has become slow.',
  question: 'How do you keep the typing hint without slowing down messages?',
  problem: {
    label: 'Every key press becomes a database row and real messages are saved slowly',
    w: 24,
    h: 9,
    nodes: [shopper, staff, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'typing: H', note: 'The shopper presses one key, and the window reports it.' },
      { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'The report is written to disk like a message.' },
      { from: 'shop', to: 'api', label: 'typing: He', note: 'The next key does the same, several times a second for one person.' },
      { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'Across all chats this is 400 of the 500 writes each second.', set: { db: 'hot' }, tag: { db: '500 writes/s' } },
      { from: 'api', to: 'staff', label: 'is typing', kind: 'event', note: 'Staff see the hint, which disappears 5 seconds after the last report.' },
    ],
  },
  options: [
    {
      id: 'pass-through',
      text: 'Send it at most every 3 seconds and never save it',
      correct: true,
      why: 'The hint is only worth something for a few seconds, so the server can pass it on and forget it. One report every 3 seconds is enough to keep a 5-second hint lit, and losing one does no harm. All 400 typing writes a second disappear, and the 100 real ones remain.',
      flow: {
        label: 'The window reports typing every few seconds and the server passes it on without saving',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'typing', note: 'The window sends this on the first key, then waits 3 seconds before it may send again.' },
          { from: 'api', to: 'staff', label: 'is typing', kind: 'event', note: 'The server forwards it from memory. The staff window hides it after 5 quiet seconds.', tag: { staff: 'hint shown' } },
          { from: 'shop', to: 'api', label: 'message', note: 'The finished message is what has to be kept.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'Only messages are written now, so they are saved quickly again.', set: { db: 'good' }, tag: { db: '100 writes/s' } },
        ],
      },
    },
    {
      id: 'own-table',
      text: 'Save it in its own small table, apart from messages',
      correct: false,
      why: 'A separate table keeps the message table and its indexes from filling with noise. The same database still has to carry out 400 extra writes every second, so it stays just as busy.',
      flow: {
        label: 'Typing rows move to a second table in the same database, which stays overloaded',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { from: 'shop', to: 'api', label: 'typing: H', note: 'Each key is still reported.' },
          { from: 'api', to: 'db', label: 'INSERT typing', kind: 'data', note: 'The row goes to another table, on the same disk of the same server.' },
          { from: 'shop', to: 'api', label: 'message', note: 'A real message arrives among all those reports.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'It waits behind the same amount of writing as before.', set: { db: 'hot' }, tag: { db: '500 writes/s' } },
        ],
      },
    },
    {
      id: 'read-copies',
      text: 'Add two read copies of the database to share the load',
      correct: false,
      why: 'Read copies are a good answer when queries that only read are swamping a database. These are writes: all of them still go to the primary, and each copy has to apply them too.',
      flow: {
        label: 'Two read copies are added but every write still goes to the primary database',
        w: 24,
        h: 10,
        nodes: [shopper, staff, api, db, { id: 'copy', label: '2 read copies', x: 19, y: 7.6, w: 4.2, h: 2, kind: 'db' }],
        hops: [
          { from: 'shop', to: 'api', label: 'typing: H', note: 'Each key is still reported.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'A read copy cannot accept a write, so the primary takes them all.', set: { db: 'hot' }, tag: { db: '500 writes/s' } },
          { from: 'db', to: 'copy', label: 'replicate', kind: 'data', note: 'The primary now also has to send every change to the copies.', tag: { copy: 'same writes' } },
          { at: 'db', note: 'Real messages are saved as slowly as before.' },
        ],
      },
    },
  ],
  explainSimply:
    'When a friend is talking you nod now and then to show you are listening. You do not nod at every word, and nobody writes the nods down.',
  costs:
    'The hint is now rough: it can stay up for a few seconds after someone stops. With several API servers, the hint must be passed between them just as messages are. The server should also limit these events itself, because a changed or broken page could still send one per key.',
  lesson: { track: 'system-design', slug: 'design-chat' },
  bottleneck: 'db',
};
