import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'reader', x: 0.3, y: 5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 7, y: 5, w: 4, h: 2, kind: 'server' };
const posts: FlowNode = { id: 'posts', label: 'posts table', sub: 'Postgres', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const store: FlowNode = { id: 'store', label: 'feed store', sub: 'a list per reader', x: 19, y: 7, w: 4.5, h: 2, kind: 'db' };
const queue: FlowNode = { id: 'q', label: 'queue', x: 7, y: 9.7, w: 4, h: 2, kind: 'queue' };
const workers: FlowNode = { id: 'w', label: 'workers', x: 13.5, y: 9.7, w: 4, h: 2, kind: 'worker' };

export const slowFeed: Scenario = {
  id: 'slow-feed',
  title: 'The page takes its time',
  situation:
    'The community page builds a feed when it is opened: it looks up the newest posts of each author the reader follows, about 200 of them, then sorts the lot. Each author has about 200 followers, 500 feeds are opened and 25 posts are written every second, and readers come back about every 20 minutes. The index on the author column is in place and healthy.',
  question: 'Opening the feed takes several seconds. What do you change?',
  problem: {
    label: 'Every feed that is opened sends about 200 lookups to the posts table',
    w: 24,
    h: 12,
    nodes: [reader, api, posts],
    hops: [
      { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the community page.' },
      { from: 'api', to: 'posts', label: '200 lookups', kind: 'data', note: 'One lookup for each followed author, and then a sort.' },
      { at: 'posts', note: '500 opens a second times 200 authors is 100,000 lookups a second.', set: { posts: 'hot' }, tag: { posts: '100,000 lookups/s' } },
      { from: 'posts', to: 'api', label: 'recent posts', kind: 'response', note: 'The feed cannot be sorted until the last answer is in.' },
      { from: 'api', to: 'reader', label: 'after 4 s', kind: 'error', note: 'The reader has been watching a blank page.', set: { reader: 'hot' } },
    ],
  },
  options: [
    {
      id: 'fill-on-post',
      text: 'Add each new post to its followers’ ready-made feeds',
      correct: true,
      why: 'Workers copy a new post into the list of each follower, so opening a feed is one read of one list. That is 25 posts times 200 followers, or 5,000 small writes a second, in place of 100,000 lookups, and no reader waits for them. A post now takes a moment to appear, and a new reader’s list has to be built the old way once.',
      flow: {
        label: 'Workers add each new post to followers’ lists, and opening a feed reads one list',
        w: 24,
        h: 12,
        nodes: [reader, api, posts, store, queue, workers],
        hops: [
          { from: 'api', to: ['posts', 'q'], label: 'new post', kind: 'event', note: 'The post is saved, and a delivery job joins the queue.' },
          { from: 'q', to: 'w', label: 'deliver', kind: 'event', note: 'A worker picks the job up and finds the author’s followers.' },
          { from: 'w', to: 'store', label: '200 copies', kind: 'data', note: 'One entry goes into each follower’s list.', tag: { store: '5,000 writes/s' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'Later a follower opens the page.' },
          { from: 'api', to: 'store', label: 'read my list', kind: 'data', note: 'The list is already in order, so one read answers.', set: { posts: 'good' }, tag: { posts: 'light work' } },
          { from: 'api', to: 'reader', label: 'feed', kind: 'response', note: 'The page appears quickly.', set: { reader: 'good' } },
        ],
      },
    },
    {
      id: 'rebuild-index',
      text: 'Rebuild the author index so each lookup runs faster',
      correct: false,
      why: 'A rebuild is worth it when an index is damaged or has swollen well beyond its data. This one is healthy, so each lookup is already about as quick as it will get. There are still 200 of them for every feed, and 100,000 a second in all.',
      flow: {
        label: 'The index is rebuilt and the same 200 lookups are still made for each feed',
        w: 24,
        h: 12,
        nodes: [reader, api, { ...posts, tone: 'hot' }],
        hops: [
          { at: 'posts', note: 'You rebuild the index on the author column.', tag: { posts: 'index rebuilt' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'The reader tries again.' },
          { from: 'api', to: 'posts', label: '200 lookups', kind: 'data', note: 'The number of lookups has not changed.', tag: { posts: '100,000 lookups/s' } },
          { from: 'api', to: 'reader', label: 'still slow', kind: 'error', note: 'The wait is about the same as before.' },
        ],
      },
    },
    {
      id: 'cache-minute',
      text: 'Keep each feed, once built, in a cache for one minute',
      correct: false,
      why: 'A short cache helps when the same feed is asked for again within the minute, such as after a quick reload. These readers come back about every 20 minutes. Their copy has long expired, so the feed is built from scratch again.',
      flow: {
        label: 'The cached copy has expired before the reader comes back',
        w: 24,
        h: 12,
        nodes: [reader, api, { ...posts, tone: 'hot' }, { ...store, id: 'cache', label: 'cache', sub: '1 minute', kind: 'cache' }],
        hops: [
          { from: 'api', to: 'cache', label: 'keep feed', kind: 'data', note: 'A freshly built feed is stored for one minute.', tag: { cache: 'expires soon' } },
          { from: 'reader', to: 'api', label: '20 min later', note: 'The reader comes back.' },
          { from: 'api', to: 'cache', label: 'any copy?', note: 'The copy expired 19 minutes ago.', tag: { cache: 'empty' } },
          { from: 'api', to: 'posts', label: '200 lookups', kind: 'data', note: 'The feed is built all over again.', tag: { posts: '100,000 lookups/s' } },
          { from: 'api', to: 'reader', label: 'after 4 s', kind: 'error', note: 'The cache saved this reader nothing.' },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine walking to 200 neighbours every time you want their news. It is far quicker if each of them drops a note in your letterbox when something happens, and you just open the box.',
  costs:
    'There is now a queue, workers and a second copy of the posts to run and watch. Changes such as an unfollow or a removed post do not reach those copies by themselves. If the app stops between saving a post and queuing the job, the post is never delivered, unless the job is saved in the same transaction (an “outbox”).',
  lesson: { track: 'backend', slug: 'dp-cqrs' },
  bottleneck: 'posts',
};
