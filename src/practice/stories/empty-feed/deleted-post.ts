import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'reader', x: 0.3, y: 5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 7, y: 5, w: 4, h: 2, kind: 'server' };
const posts: FlowNode = { id: 'posts', label: 'posts table', sub: 'Postgres', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const store: FlowNode = { id: 'store', label: 'feed store', sub: 'copies of posts', x: 19, y: 7, w: 4.5, h: 2, kind: 'db' };
const worker: FlowNode = { id: 'w', label: 'workers', x: 11, y: 9.7, w: 4, h: 2, kind: 'worker' };
const nodes = [reader, api, posts, store];

export const deletedPost: Scenario = {
  id: 'deleted-post',
  title: 'Deleted, but still on screen',
  situation:
    'A seller posted a customer’s address by mistake and deleted the post, which marked it as deleted in the posts table at once. Feeds show their own stored copies of posts as they are, this one is in 90,000 feeds, and a clean-up job has to search each feed for its copy, which it manages for 300 feeds a second. The post must be gone the very next time anyone loads a feed.',
  question: 'How do you make a deleted post vanish straight away?',
  problem: {
    label: 'The post is marked deleted, but feeds still hold their own copies of it',
    w: 24,
    h: 12,
    nodes,
    hops: [
      { from: 'api', to: 'posts', label: 'mark deleted', kind: 'data', note: 'The posts table knows at once.' },
      { at: 'store', note: 'The 90,000 copies in feeds are untouched.', tag: { store: '90,000 copies' } },
      { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the page a moment later.' },
      { from: 'api', to: 'store', label: 'read my list', kind: 'data', note: 'The stored copies are shown as they are.' },
      { from: 'api', to: 'reader', label: 'address shown', kind: 'error', note: 'The deleted post is on the screen.', set: { reader: 'hot' } },
    ],
  },
  options: [
    {
      id: 'clean-job',
      text: 'Start a job at once that removes it from every feed',
      correct: false,
      why: 'A clean-up job is the right way to get rid of the copies, and you will still want one. But 90,000 at 300 a second takes 300 seconds. For five minutes some readers still see the address.',
      flow: {
        label: 'The clean-up takes five minutes, so a feed loaded in that time still has the post',
        w: 24,
        h: 12,
        nodes: [...nodes, worker],
        hops: [
          { from: 'api', to: 'w', label: 'remove post', kind: 'event', note: 'The job starts right away.' },
          { from: 'w', to: 'store', label: '300/s', kind: 'data', note: 'All the copies will take 300 seconds.', tag: { store: '5 minutes' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader loads the page after one minute.' },
          { from: 'api', to: 'reader', label: 'address shown', kind: 'error', note: 'The job has not reached this feed yet.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'check-on-read',
      text: 'Look up each post’s status whenever a feed is read',
      correct: true,
      why: 'Before answering, the API asks the posts table which of the 20 posts on this page are marked deleted, and drops them. It is one query by primary key per page, and it takes effect from the next load. Ask an up-to-date database, because a lagging copy could still miss the mark.',
      flow: {
        label: 'Each feed load asks which of its posts are deleted and leaves them out',
        w: 24,
        h: 12,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the page.' },
          { from: 'api', to: 'store', label: 'read my list', kind: 'data', note: 'The list still contains the old copy.' },
          { from: 'api', to: 'posts', label: 'which are deleted?', kind: 'data', note: 'One query covers all the posts on this page.' },
          { from: 'posts', to: 'api', label: 'this one', kind: 'response', note: 'The mark is already there.' },
          { from: 'api', to: 'reader', label: '19 posts', kind: 'response', note: 'The deleted post is left out.', set: { reader: 'good' }, tag: { reader: 'post gone' } },
        ],
      },
    },
    {
      id: 'hourly-rebuild',
      text: 'Rebuild every feed from the posts table each hour',
      correct: false,
      why: 'A regular rebuild repairs copies that have drifted from the source, so it can be a useful safety net. An hour is far longer than the next feed load. It is even slower than removing this one post.',
      flow: {
        label: 'The address stays in feeds until the next hourly rebuild',
        w: 24,
        h: 12,
        nodes: [...nodes, worker],
        hops: [
          { at: 'w', note: 'A rebuild is now planned for every hour.', tag: { w: 'next hourly' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader loads the page before then.' },
          { from: 'api', to: 'store', label: 'read my list', kind: 'data', note: 'The old copy is still there.' },
          { from: 'api', to: 'reader', label: 'address shown', kind: 'error', note: 'It may stay visible for up to an hour.', set: { reader: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'You have handed out thousands of leaflets with a wrong line in them. Collecting them all takes time. Someone at the door who crosses the line out as each person comes in works at once.',
  costs:
    'Every feed load now does one more lookup, and a page may come back with fewer than 20 posts. Still run the clean-up job afterwards, to remove the stored copies of the address. A page already open on someone’s screen keeps showing it until they reload.',
  lesson: { track: 'system-design', slug: 'design-news-feed' },
  bottleneck: 'reader',
};
