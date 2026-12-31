import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'readers', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 9.5, y: 3, w: 4, h: 2, kind: 'server' };
const posts: FlowNode = { id: 'posts', label: 'like count', sub: 'Postgres', x: 19, y: 3, w: 4.5, h: 2, kind: 'db' };
const nodes = [reader, api, posts];

export const stuckLikes: Scenario = {
  id: 'stuck-likes',
  title: 'The post everyone likes',
  situation:
    'One post is taking off with 1,500 likes a second, and many of those likes time out while the database’s processor is mostly idle. Each like is already one short `UPDATE`, found by primary key, that adds 1 to the post’s count. It holds that row for 2 ms until it commits.',
  question: 'What do you change so that the likes stop timing out?',
  problem: {
    label: 'Every like changes the same row, one at a time, and the rest wait',
    w: 24,
    h: 8,
    nodes,
    hops: [
      { from: 'reader', to: 'api', label: '1,500 likes/s', note: 'Likes pour in for one post.' },
      { from: 'api', to: 'posts', label: 'add 1', kind: 'data', note: 'Every one of them changes the same row.' },
      { at: 'posts', note: 'A row held for 2 ms can change at most 500 times a second.', set: { posts: 'hot' }, tag: { posts: 'max 500/s' } },
      { from: 'api', to: 'reader', label: 'timeout', kind: 'error', note: 'The other 1,000 a second join a line that only grows.' },
    ],
  },
  options: [
    {
      id: 'post-index',
      text: 'Add an index on the post id, so the row is found sooner',
      correct: false,
      why: 'An index helps when the database must search for a row. The primary key already has one, so the row is found at once. The time goes in waiting for the lock on it.',
      flow: {
        label: 'The row was already found quickly, and likes still wait for its lock',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { at: 'posts', note: 'You add one more index on the same column.', tag: { posts: 'new index' } },
          { from: 'api', to: 'posts', label: 'add 1', kind: 'data', note: 'Finding the row was never the slow part.' },
          { at: 'posts', note: 'Still one change at a time, 2 ms each.', set: { posts: 'hot' }, tag: { posts: 'max 500/s' } },
          { from: 'api', to: 'reader', label: 'timeout', kind: 'error', note: 'Likes keep failing.' },
        ],
      },
    },
    {
      id: 'spread-rows',
      text: 'Spread the count over 20 rows and sum them when read',
      correct: true,
      why: 'Each like adds 1 to one of 20 rows picked at random, and the total is their sum. Each row then gets about 75 likes a second, far below its 500. Reading the count now means 20 rows, so keep the sum in a short-lived cache if the post is viewed a lot.',
      flow: {
        label: 'Likes are shared among 20 rows, so none of them is overloaded',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: '1,500 likes/s', note: 'The same flood of likes arrives.' },
          { from: 'api', to: 'posts', label: 'random row', kind: 'data', note: 'Each like picks one of the 20 rows.', tag: { posts: '20 rows' } },
          { at: 'posts', note: '1,500 shared by 20 is about 75 a second for each row.', set: { posts: 'good' }, tag: { posts: '75/s each' } },
          { from: 'api', to: 'reader', label: 'liked', kind: 'response', note: 'Likes go through without a long wait.' },
          { from: 'posts', to: 'api', label: 'sum of 20', kind: 'response', note: 'The count shown is all the rows added up.' },
        ],
      },
    },
    {
      id: 'more-connections',
      text: 'Allow many more database connections for the likes',
      correct: false,
      why: 'A larger pool is useful when likes cannot reach a database that has work to spare. These likes do reach it, and then wait for one row. Extra connections just mean more likes standing in the same line.',
      flow: {
        label: 'More connections send more likes to wait for the same row',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { at: 'api', note: 'You raise the limit on connections.', tag: { api: 'bigger pool' } },
          { from: 'api', to: 'posts', label: 'add 1', kind: 'data', note: 'More likes reach the database at once.' },
          { at: 'posts', note: 'They queue for the one row, which still manages 500 a second.', set: { posts: 'hot' }, tag: { posts: 'longer line' } },
          { from: 'api', to: 'reader', label: 'timeout', kind: 'error', note: 'As many likes fail as before.' },
        ],
      },
    },
  ],
  explainSimply:
    'A crowd is putting coins into one collection tin through a narrow slot, one at a time. Put out 20 tins and the crowd moves quickly. To get the total, you count all the tins and add them up.',
  costs:
    'The count is no longer in one place: reading it adds up 20 rows, and a cached total can be a little old. The rows must be created for the post first, with its current total in one of them, and likes that arrive during the switch must not be dropped.',
  lesson: { track: 'system-design', slug: 'db-transactions-in-practice' },
  bottleneck: 'posts',
};
