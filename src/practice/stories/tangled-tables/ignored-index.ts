import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '400k users', x: 19, y: 3.5, kind: 'db' };

export const ignoredIndex: Scenario = {
  id: 'ignored-index',
  title: 'Login reads every account',
  situation:
    'People type their email with any mix of capitals, so login runs `WHERE lower(email) = lower($1)`. The `email` column has a unique index, rebuilt yesterday, yet each login takes 300 ms. The query plan shows a sequential scan that reads all 400,000 users.',
  question: 'What do you do so that login stops reading every user?',
  problem: {
    label: 'The index holds the emails as typed, so it cannot answer a search on the lowercased form',
    w: 24,
    h: 10,
    nodes: [shopper, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'log in', note: 'A shopper enters their email and password.' },
      { from: 'api', to: 'db', label: 'find by email', kind: 'data', note: 'The query compares the lowercased column with the lowercased input.' },
      { at: 'db', note: 'The index is sorted by the stored text, not by what `lower` turns it into.', tag: { db: 'index unused' } },
      { at: 'db', note: 'So it computes `lower` for every row and tests each one.', set: { db: 'hot' }, tag: { db: '400k read' } },
      { from: 'db', to: 'api', label: 'one user', kind: 'response', note: 'The single row arrives after 300 ms.', tag: { db: '300 ms' } },
    ],
  },
  options: [
    {
      id: 'expression',
      text: 'Index the very expression that login compares',
      correct: true,
      why: '`CREATE INDEX CONCURRENTLY ON users (lower(email))` stores the lowercased form in sorted order, so the query can jump to it. It is used only when the query contains that same expression. Making it `UNIQUE` would also forbid two accounts that differ only in capitals, but the build fails if such pairs already exist.',
      flow: {
        label: 'With the lowercased emails indexed, login jumps straight to the one matching user',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build the index while the shop keeps running.', tag: { db: 'new index' } },
          { from: 'shop', to: 'api', label: 'log in', note: 'The shopper logs in again.' },
          { from: 'api', to: 'db', label: 'find by email', kind: 'data', note: 'The query has not changed.' },
          { at: 'db', note: 'It looks the value up in the new index and fetches that row.', set: { db: 'good' }, tag: { db: '1 row read' } },
          { from: 'db', to: 'api', label: 'one user', kind: 'response', note: 'The answer takes milliseconds.', tag: { db: 'few ms' } },
        ],
      },
    },
    {
      id: 'rebuild-email',
      text: 'Rebuild the `email` index to clear out any bloat',
      correct: false,
      why: 'Rebuilding helps an index that has grown large and slow after many changes. This one was rebuilt yesterday. A fresh copy holds the same values in the same order, which this query cannot search.',
      flow: {
        label: 'The fresh copy of the email index is just as unusable for the lowercased search',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You rebuild it. It still stores the emails as typed.', tag: { db: 'rebuilt' } },
          { from: 'api', to: 'db', label: 'find by email', kind: 'data', note: 'The same query arrives.' },
          { at: 'db', note: 'The planner still cannot use it.', tag: { db: '400k read' } },
          { from: 'db', to: 'api', label: 'one user', kind: 'response', note: 'Login is as slow as before.', tag: { db: '300 ms' } },
        ],
      },
    },
    {
      id: 'email-name',
      text: 'Add a second index on `email` together with name',
      correct: false,
      why: 'An index on two columns helps queries that filter or sort by both, in that order. This one still stores the email as typed, and login never asks about the name. It adds work to every sign-up and helps nothing here.',
      flow: {
        label: 'The wider index still stores emails as typed, so the scan remains',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You add the two-column index.', tag: { db: '2 indexes' } },
          { from: 'api', to: 'db', label: 'find by email', kind: 'data', note: 'The same query arrives.' },
          { at: 'db', note: 'Neither index is sorted by the lowercased email.', tag: { db: '400k read' } },
          { from: 'db', to: 'api', label: 'one user', kind: 'response', note: 'There is no gain, and more to maintain.', tag: { db: '300 ms' } },
        ],
      },
    },
  ],
  explainSimply:
    'A phone book sorted by surname is no help if you only know how a name sounds. You make a second list sorted by sound, and then you can look it up directly.',
  costs:
    'It is one more index to store and to update on each sign-up or email change. A query that compares the email in another way, such as plain `email = $1`, does not use it.',
  lesson: { track: 'backend', slug: 'indexes' },
  bottleneck: 'db',
};
