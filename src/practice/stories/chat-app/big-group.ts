import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 0.8, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9, y: 0.8, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'messages', x: 19, y: 0.8, w: 4.4, h: 2, kind: 'db' };
const push: FlowNode = { id: 'push', label: 'push service', x: 19, y: 7.8, w: 4.4, h: 2, kind: 'external' };

export const bigGroup: Scenario = {
  id: 'big-group',
  title: 'Posting to a crowd',
  situation:
    'A restock news group has 20,000 members, and when staff post, the API saves the message and then sends every member’s notification before it answers. The push service accepts only 500 a second, so the answer takes 40 seconds; the staff page gives up after 30, shows “not sent”, and staff post it again.',
  question: 'How do you let staff post without the long wait?',
  problem: {
    label: 'The request waits for 20,000 notifications, the staff page gives up and the post is sent twice',
    w: 24,
    h: 10.5,
    nodes: [staff, api, db, push],
    hops: [
      { from: 'staff', to: 'api', label: 'post', note: 'A staff member posts one message to the group.' },
      { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'It is stored quickly.' },
      { from: 'api', to: 'push', label: '20,000 pushes', note: 'At 500 a second this takes 40 seconds, and the request stays open all that time.', set: { api: 'hot' }, tag: { api: '40 s' } },
      { at: 'staff', note: 'After 30 seconds the page gives up and says the post failed.', set: { staff: 'hot' }, tag: { staff: 'not sent' } },
      { from: 'staff', to: 'api', label: 'post again', kind: 'error', note: 'The first request is still running, so members get the news twice.' },
    ],
  },
  options: [
    {
      id: 'worker-delivers',
      text: 'Save it, answer, and have a worker deliver it',
      correct: true,
      why: 'Staff only need to know that the post is safe. The API stores the message and a delivery job together in one transaction, then answers; a worker takes the job and sends at the pace the push service allows. The last member is still notified about 40 seconds later, but nobody sits waiting.',
      flow: {
        label: 'The API saves the post and a job, answers at once and a worker sends the notifications',
        w: 24,
        h: 10.5,
        nodes: [staff, api, db, push, { id: 'wk', label: 'worker', x: 9, y: 7.8, w: 4.5, h: 2, kind: 'worker' }],
        hops: [
          { from: 'staff', to: 'api', label: 'post', note: 'The same message arrives.' },
          { from: 'api', to: 'db', label: 'save + job', kind: 'data', note: 'Both are written together, so a saved post cannot lose its delivery.' },
          { from: 'api', to: 'staff', label: 'posted', kind: 'response', note: 'The answer goes back in well under a second.', set: { staff: 'good' }, tag: { staff: 'posted' } },
          { from: 'db', to: 'wk', label: 'take job', kind: 'event', note: 'A separate process picks the job up.' },
          { from: 'wk', to: 'push', label: '500 a second', note: 'It works through the members in batches and records how far it got.', tag: { wk: '40 s in all' } },
        ],
      },
    },
    {
      id: 'longer-limit',
      text: 'Let the page wait up to 60 seconds before it gives up',
      correct: false,
      why: 'A longer limit suits a request that now and then runs a little over. It would stop the false “not sent” here, but staff still wait 40 seconds, and a group of 40,000 would need 80.',
      flow: {
        label: 'The page waits longer and staff still sit through forty seconds',
        w: 24,
        h: 10.5,
        nodes: [staff, api, db, push],
        hops: [
          { from: 'staff', to: 'api', label: 'post', note: 'The page will now wait for 60 seconds.' },
          { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'Saving is as quick as before.' },
          { from: 'api', to: 'push', label: '20,000 pushes', note: 'The push service still takes 500 a second.', set: { api: 'hot' }, tag: { api: '40 s' } },
          { from: 'api', to: 'staff', label: 'posted', kind: 'response', note: 'The answer is right this time, and arrives after 40 seconds.', set: { staff: 'hot' }, tag: { staff: 'waited 40 s' } },
        ],
      },
    },
    {
      id: 'all-together',
      text: 'Start all 20,000 pushes together with `Promise.all`',
      correct: false,
      why: '`Promise.all` cuts the time when calls are waiting on a service that can take them all at once. This one takes 500 a second, so it refuses most of a sudden 20,000, and those members hear nothing unless the code retries.',
      flow: {
        label: 'All pushes are sent at once and the push service refuses most of them',
        w: 24,
        h: 10.5,
        nodes: [staff, api, db, push],
        hops: [
          { from: 'staff', to: 'api', label: 'post', note: 'The same message arrives.' },
          { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'It is stored.' },
          { from: 'api', to: 'push', label: 'all at once', note: 'Every call starts in the same moment, far above the limit.', set: { api: 'hot' } },
          { from: 'push', to: 'api', label: '429', kind: 'error', note: 'The service answers “too many requests” to most of them.', tag: { push: 'refusing' } },
          { from: 'api', to: 'staff', label: 'failed', kind: 'error', note: '`Promise.all` fails at the first refusal, so staff are told the post failed.', set: { staff: 'hot' }, tag: { staff: 'failed' } },
        ],
      },
    },
  ],
  explainSimply:
    'At a post office counter you hand over your bundle of letters, get a receipt and leave. You do not wait there until the last letter reaches the last door.',
  costs:
    'You now run a worker and have to watch for jobs that pile up or fail. A job that restarts can send some notifications twice, and staff see “posted” before everyone has heard.',
  lesson: { track: 'system-design', slug: 'queues' },
  bottleneck: 'staff',
};
