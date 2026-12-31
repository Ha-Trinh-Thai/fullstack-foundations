import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const visitor: FlowNode = { id: 'visitor', label: 'visitor', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 8.5, y: 1, w: 4.5, h: 2, kind: 'server' };
const redis: FlowNode = { id: 'redis', label: 'Redis', x: 18.5, y: 1, w: 4.5, h: 2, kind: 'cache' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '2,000 rows/s max', x: 18.5, y: 8, w: 4.5, h: 2, kind: 'db' };

export const slowClicks: Scenario = {
  id: 'slow-clicks',
  title: 'Every click waits',
  situation:
    'Before sending a visitor on, the API finds the target in Redis (2 ms) and then saves the click in Postgres (60 ms). An advert that runs all evening brings 3,000 clicks a second, but the click table takes only 2,000 new rows a second. The owner wants a click total for each link, and a few minutes’ delay is fine.',
  question: 'How do you make the redirects quick again?',
  problem: {
    label: 'Each redirect waits for its click to be saved, and more clicks arrive than the table can take',
    w: 24,
    h: 11,
    nodes: [visitor, api, redis, db],
    hops: [
      { from: 'visitor', to: 'api', label: '3,000 clicks/s', note: 'The advert is running.' },
      { from: 'api', to: 'redis', label: 'find target', note: 'This takes 2 ms.' },
      { from: 'api', to: 'db', label: 'insert click', kind: 'data', note: 'One new row for every click, and 1,000 a second more than the table can take.', set: { db: 'hot' }, tag: { db: 'falling behind' } },
      { from: 'db', to: 'api', label: 'saved', kind: 'response', note: 'The reply takes 60 ms, and unsaved writes are lining up.', tag: { api: 'waiting' } },
      { from: 'api', to: 'visitor', label: 'slow redirect', kind: 'error', note: 'Only now is the visitor sent on.' },
    ],
  },
  options: [
    {
      id: 'queue-batch',
      text: 'Queue each click, and have a worker save totals every minute',
      correct: true,
      why: 'The API hands the click to a queue and answers at once. A worker adds up the clicks and writes one total per link per minute: with about 500 links in use, that is some 500 rows a minute instead of 180,000. The adding up matters as much as the queue, since a worker that saved each click would still fall behind.',
      flow: {
        label: 'Clicks go on a queue, the redirect answers at once, and a worker writes one total per link each minute',
        w: 24,
        h: 11,
        nodes: [
          visitor,
          api,
          redis,
          { ...db, tone: 'hot' },
          { id: 'queue', label: 'queue', x: 0.3, y: 8, w: 3.4, h: 2, kind: 'queue' },
          { id: 'worker', label: 'worker', x: 9, y: 8, w: 4, h: 2, kind: 'worker' },
        ],
        hops: [
          { from: 'visitor', to: 'api', label: '3,000 clicks/s', note: 'The same crowd arrives, and Redis still finds each target in 2 ms.' },
          { from: 'api', to: 'queue', label: 'click event', kind: 'event', note: 'Handing over a small message takes about 2 ms here.' },
          { from: 'api', to: 'visitor', label: 'redirect', kind: 'response', note: 'The visitor no longer waits for Postgres.', tag: { api: 'about 4 ms' } },
          { from: 'queue', to: 'worker', label: 'a minute of clicks', kind: 'event', note: 'The worker takes them in batches and counts them per link.' },
          { from: 'worker', to: 'db', label: '500 totals', kind: 'data', note: 'It adds each link’s count to its total, once a minute.', set: { db: 'good' }, tag: { db: 'light work' } },
        ],
      },
    },
    {
      id: 'answer-first',
      text: 'Send the visitor on first, then save each click to the table',
      correct: false,
      why: 'Replying first is fine when the database can keep up and losing a few writes is acceptable. Here 1,000 more clicks arrive each second than can be saved. They pile up in the API servers’ memory, 600,000 after ten minutes, until a server runs out and restarts.',
      flow: {
        label: 'Redirects answer first, but unsaved clicks pile up in the servers until they fail',
        w: 24,
        h: 11,
        nodes: [visitor, api, redis, { ...db, tone: 'hot' }],
        hops: [
          { from: 'visitor', to: 'api', label: '3,000 clicks/s', note: 'The same crowd arrives.' },
          { from: 'api', to: 'visitor', label: 'redirect', kind: 'response', note: 'At first this is quick.' },
          { from: 'api', to: 'db', label: 'insert each click', kind: 'data', note: 'The table still takes only 2,000 a second.', tag: { db: 'falling behind' } },
          { at: 'api', note: 'After ten minutes 600,000 clicks are waiting in memory.', set: { api: 'hot' }, tag: { api: 'memory filling' } },
          { from: 'api', to: 'visitor', label: 'errors', kind: 'error', note: 'A full server restarts, loses the waiting clicks and drops visitors.' },
        ],
      },
    },
    {
      id: 'add-index',
      text: 'Add an index to the clicks table, so that saving gets quicker',
      correct: false,
      why: 'An index speeds up reading, such as finding one link’s clicks. It does the opposite for writing: every new row must now be added to the index as well. The table takes even fewer rows a second.',
      flow: {
        label: 'The new index adds work to every insert, so redirects get slower',
        w: 24,
        h: 11,
        nodes: [visitor, api, redis, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build an index on the click table.', tag: { db: 'new index' } },
          { from: 'visitor', to: 'api', label: '3,000 clicks/s', note: 'The same crowd arrives.' },
          { from: 'api', to: 'db', label: 'insert + index', kind: 'data', note: 'Each click now costs the database more work.', tag: { db: 'further behind' } },
          { from: 'api', to: 'visitor', label: 'slower redirect', kind: 'error', note: 'Visitors wait even longer.' },
        ],
      },
    },
  ],
  explainSimply:
    'A doorman writes every visitor into a heavy ledger before letting them in, and people pile up outside. Instead he drops a token in a box and waves them on. Once a minute a helper counts the tokens and writes one number.',
  costs:
    'Totals lag by about a minute, and a crash can lose a few clicks or count a batch twice. There is now a queue and a worker to run and watch.',
  lesson: { track: 'system-design', slug: 'design-url-shortener' },
  bottleneck: 'db',
};
