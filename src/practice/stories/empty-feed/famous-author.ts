import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const singer: FlowNode = { id: 'singer', label: 'singer', x: 0.3, y: 5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 7, y: 5, w: 4, h: 2, kind: 'server' };
const posts: FlowNode = { id: 'posts', label: 'posts table', sub: 'Postgres', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const store: FlowNode = { id: 'store', label: 'feed store', sub: 'max 20,000/s', x: 19, y: 7, w: 4.5, h: 2, kind: 'db' };
const queue: FlowNode = { id: 'q', label: 'queue', x: 7, y: 9.7, w: 4, h: 2, kind: 'queue' };
const workers: FlowNode = { id: 'w', label: 'workers', x: 13.5, y: 9.7, w: 4, h: 2, kind: 'worker' };
const reader: FlowNode = { id: 'reader', label: 'reader', x: 0.3, y: 0.5, w: 3, h: 2, kind: 'client' };
const nodes = [singer, api, posts, store, queue, workers];

export const famousAuthor: Scenario = {
  id: 'famous-author',
  title: 'One singer, and everyone waits',
  situation:
    'A singer with 2,000,000 followers has joined the community, and each time she posts, everyone else’s new posts reach feeds more than a minute late. Delivery workers take posts from the queue in order and write one feed entry per follower, and ordinary posts need 5,000 entries a second. During her posts the feed store is full at its limit of 20,000 entries a second.',
  question: 'What do you change so that her posts stop holding up everyone else’s?',
  problem: {
    label: 'One post needs two million feed entries, and the posts behind it wait in the queue',
    w: 24,
    h: 12,
    nodes,
    hops: [
      { from: 'singer', to: 'api', label: 'new post', note: 'The singer posts a photo.' },
      { from: 'api', to: 'q', label: 'deliver', kind: 'event', note: 'One delivery job joins the queue.' },
      { from: 'q', to: 'w', label: 'her post', kind: 'event', note: 'The workers start on her 2,000,000 followers.' },
      { from: 'w', to: 'store', label: '2,000,000 entries', kind: 'data', note: 'At 20,000 a second, this one post takes 100 seconds.', set: { store: 'hot' }, tag: { store: 'full' } },
      { from: 'api', to: 'q', label: 'other posts', kind: 'event', note: 'Everyone else’s posts join the line behind hers.', set: { q: 'hot' }, tag: { q: 'all waiting' } },
    ],
  },
  options: [
    {
      id: 'more-workers',
      text: 'Run three times as many delivery workers on the queue',
      correct: false,
      why: 'More workers help when the workers are what is busy, for example if the feed store had capacity to spare. Here the store already takes all it can. The new workers only share the same 20,000 writes a second.',
      flow: {
        label: 'More workers share the same limit of the feed store',
        w: 24,
        h: 12,
        nodes: nodes.map((n) => (n.id === 'w' ? { ...n, label: '3x workers' } : n)),
        hops: [
          { from: 'api', to: 'q', label: 'her post', kind: 'event', note: 'The singer posts again.' },
          { from: 'q', to: 'w', label: 'deliver', kind: 'event', note: 'Many more hands are ready to write.' },
          { from: 'w', to: 'store', label: '20,000/s', kind: 'data', note: 'The store accepts no more than before.', set: { store: 'hot' }, tag: { store: 'still full' } },
          { at: 'q', note: 'Her post still takes 100 seconds, and the others still wait.', set: { q: 'hot' }, tag: { q: 'still waiting' } },
        ],
      },
    },
    {
      id: 'bigger-queue',
      text: 'Give the queue far more room, so it can hold every job',
      correct: false,
      why: 'More room helps when a short burst would overflow the queue and jobs would be lost. No job is lost here. A longer queue holds a longer line, and the line moves no faster.',
      flow: {
        label: 'A larger queue holds the waiting posts, and they arrive just as late',
        w: 24,
        h: 12,
        nodes,
        hops: [
          { at: 'q', note: 'You make the queue ten times larger.', tag: { q: 'more room' } },
          { from: 'api', to: 'q', label: 'her post', kind: 'event', note: 'The singer posts again.' },
          { from: 'w', to: 'store', label: '2,000,000 entries', kind: 'data', note: 'Writing them takes the same 100 seconds.', set: { store: 'hot' }, tag: { store: 'full' } },
          { from: 'api', to: 'q', label: 'other posts', kind: 'event', note: 'They have plenty of space to wait in.', set: { q: 'hot' }, tag: { q: 'still waiting' } },
        ],
      },
    },
    {
      id: 'keep-once',
      text: 'Store famous authors’ posts once and fetch them on reading',
      correct: true,
      why: 'Above a limit, say 100,000 followers, a post is saved and not copied. When a feed is opened, the API fetches recent posts of the few famous authors that reader follows and merges them with the ready-made list. Keep those recent posts in a cache, because very many readers ask for them. Everyone else’s posts are delivered as before.',
      flow: {
        label: 'The famous post is saved once and merged into a feed when it is read',
        w: 24,
        h: 12,
        nodes: [...nodes, reader],
        hops: [
          { from: 'singer', to: 'api', label: 'new post', note: 'The singer posts a photo.' },
          { from: 'api', to: 'posts', label: 'save once', kind: 'data', note: 'No delivery job is made for her 2,000,000 followers.', tag: { q: 'no long line' }, set: { q: 'good' } },
          { from: 'w', to: 'store', label: '5,000/s', kind: 'data', note: 'The workers carry only ordinary posts, well within the limit.', set: { store: 'good' }, tag: { store: 'room to spare' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'A follower of the singer opens the page.' },
          { from: 'api', to: ['store', 'posts'], label: 'list + her posts', kind: 'data', note: 'The API reads the ready-made list and her recent posts, then sorts them together.' },
          { from: 'api', to: 'reader', label: 'feed', kind: 'response', note: 'Her photo is in it.' },
        ],
      },
    },
  ],
  explainSimply:
    'A school sends notes home by hand, which is fine for one class. For news that concerns the whole town, it pins one poster at the gate, and people read it as they pass.',
  costs:
    'There are now two ways for a post to reach a feed, and a follower limit to choose and tune. Every feed load has a little more work. Decide what happens when an author crosses the limit, so that no post appears twice or goes missing.',
  lesson: { track: 'system-design', slug: 'design-news-feed' },
  bottleneck: 'store',
};
