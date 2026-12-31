import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const author: FlowNode = { id: 'author', label: 'author', x: 0.3, y: 5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 7, y: 5, w: 4, h: 2, kind: 'server' };
const posts: FlowNode = { id: 'posts', label: 'posts table', sub: 'main database', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const copy: FlowNode = { id: 'copy', label: 'feed copy', sub: 'under 1 s behind', x: 19, y: 7, w: 4.5, h: 2, kind: 'db' };
const queue: FlowNode = { id: 'q', label: 'queue', x: 7, y: 9.7, w: 4, h: 2, kind: 'queue' };
const nodes = [author, api, posts, copy, queue];

export const missingOwnPost: Scenario = {
  id: 'missing-own-post',
  title: 'Posted, and nowhere to be seen',
  situation:
    'You publish a post, the app opens your feed, and the post is not there; it turns up about 40 seconds later. The post is in the posts table at once, but the workers that add it to feeds are 40 seconds behind this evening. The feed lists are in Postgres too, and are read from a copy that is less than 1 second behind the main database.',
  question: 'Authors think their posts are lost. What do you change?',
  problem: {
    label: 'The post is saved at once, but its feed entry waits 40 seconds for a worker',
    w: 24,
    h: 12,
    nodes,
    hops: [
      { from: 'author', to: 'api', label: 'publish', note: 'An author writes a post.' },
      { from: 'api', to: 'posts', label: 'save post', kind: 'data', note: 'It is safe in the posts table straight away.' },
      { from: 'api', to: 'q', label: 'deliver', kind: 'event', note: 'The delivery job waits its turn.', tag: { q: '40 s behind' } },
      { from: 'api', to: 'copy', label: 'read my feed', kind: 'data', note: 'No worker has added the entry yet.' },
      { from: 'api', to: 'author', label: 'post missing', kind: 'error', note: 'The author thinks it was lost and may post it again.', set: { author: 'hot' } },
    ],
  },
  options: [
    {
      id: 'add-own',
      text: 'Add the reader’s own newest posts from the posts table',
      correct: true,
      why: 'When building a feed, the API also fetches the reader’s few latest posts from the main posts table and merges them by id. When the delivered entry arrives, show that post once, not twice. Followers still wait for the workers, but the author sees the post at once.',
      flow: {
        label: 'The feed is built from the ready-made list plus the reader’s own recent posts',
        w: 24,
        h: 12,
        nodes,
        hops: [
          { from: 'api', to: 'posts', label: 'save post', kind: 'data', note: 'The post is saved, and delivery is still slow.', tag: { q: '40 s behind' } },
          { from: 'author', to: 'api', label: 'open feed', note: 'The app opens the author’s feed.' },
          { from: 'api', to: 'copy', label: 'read list', kind: 'data', note: 'Other people’s posts come from the copy, as before.' },
          { from: 'api', to: 'posts', label: 'my latest posts', kind: 'data', note: 'The author’s own posts come from the main table.' },
          { from: 'api', to: 'author', label: 'post on top', kind: 'response', note: 'The two are merged, with no post twice.', set: { author: 'good' }, tag: { author: 'sees it' } },
        ],
      },
    },
    {
      id: 'read-main',
      text: 'Read feeds from the main database instead of its copy',
      correct: false,
      why: 'Reading the main database helps when a copy is behind on rows that have already been written. This copy is under a second behind. The missing feed entry has not been written anywhere yet, so the main database does not have it either.',
      flow: {
        label: 'The main database has no feed entry either, because no worker has made it',
        w: 24,
        h: 12,
        nodes: [...nodes, { ...copy, id: 'main', label: 'feed table', sub: 'main database', x: 12.5, y: 9.7 }],
        hops: [
          { from: 'author', to: 'api', label: 'open feed', note: 'The author has just published.' },
          { from: 'api', to: 'main', label: 'read my feed', kind: 'data', note: 'This time the main database is asked.' },
          { from: 'main', to: 'api', label: 'no new entry', kind: 'response', note: 'The job is still waiting in the queue.', tag: { q: '40 s behind' } },
          { from: 'api', to: 'author', label: 'post missing', kind: 'error', note: 'The feed looks just as it did before.', set: { author: 'hot' } },
        ],
      },
    },
    {
      id: 'reload-often',
      text: 'Have the app reload the feed again every five seconds',
      correct: false,
      why: 'Reloading can show new posts to someone who leaves the page open. It cannot show an entry that does not exist yet, so for about 40 seconds each reload looks the same. It also adds many requests while the system is already behind.',
      flow: {
        label: 'Each reload reads the same feed until a worker adds the entry',
        w: 24,
        h: 12,
        nodes,
        hops: [
          { from: 'author', to: 'api', label: 'reload at 5 s', note: 'The app asks again.' },
          { from: 'api', to: 'copy', label: 'read my feed', kind: 'data', note: 'The list has not changed.', tag: { q: '40 s behind' } },
          { from: 'api', to: 'author', label: 'post missing', kind: 'error', note: 'The same happens on each try for about 40 seconds.', set: { author: 'hot' }, tag: { author: 'still waiting' } },
        ],
      },
    },
  ],
  explainSimply:
    'You send a letter to the club newsletter, which is printed later. To save you wondering, the secretary clips your own letter to the front of your copy straight away.',
  costs:
    'Every feed load makes one more query, and the code must remove the double later. This covers only your own posts: followers still see them late until the workers catch up, so find out why they are behind.',
  lesson: { track: 'backend', slug: 'dp-cqrs' },
  bottleneck: 'author',
};
