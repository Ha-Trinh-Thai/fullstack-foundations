import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const queue: FlowNode = { id: 'q', label: 'queue', x: 0.3, y: 0.5, w: 3.5, h: 2, kind: 'queue' };
const workers: FlowNode = { id: 'w', label: 'workers', x: 9.5, y: 0.5, w: 4, h: 2, kind: 'worker' };
const store: FlowNode = { id: 'store', label: 'feed store', sub: 'a list per reader', x: 19, y: 4, w: 4.5, h: 2, kind: 'db' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 9.5, y: 7.5, w: 4, h: 2, kind: 'server' };
const reader: FlowNode = { id: 'reader', label: 'follower', x: 0.3, y: 7.5, w: 3.5, h: 2, kind: 'client' };
const nodes = [queue, workers, store, api, reader];

export const twiceInFeed: Scenario = {
  id: 'twice-in-feed',
  title: 'Seeing double',
  situation:
    'A delivery worker was adding a post to the feeds of 4,000 followers when its machine crashed after 2,000. The queue rightly handed the job to another worker, which began at the first follower again, and 2,000 people now see the post twice. Machines will go on crashing, and every follower must still get every post.',
  question: 'What do you change before the next machine crashes?',
  problem: {
    label: 'The job runs again from the start and adds a second entry to feeds already done',
    w: 24,
    h: 10,
    nodes,
    hops: [
      { from: 'q', to: 'w', label: 'deliver', kind: 'event', note: 'A worker takes the job for 4,000 followers.' },
      { from: 'w', to: 'store', label: '2,000 entries', kind: 'data', note: 'Half of the feeds are done when the machine dies.', tag: { w: 'crashed' } },
      { from: 'q', to: 'w', label: 'deliver again', kind: 'event', note: 'No reply came, so the queue hands the job to another worker.', tag: { w: 'second run' } },
      { from: 'w', to: 'store', label: '4,000 entries', kind: 'data', note: 'It starts at the top, so the first 2,000 get another copy.', tag: { store: '2,000 doubles' } },
      { from: 'api', to: 'reader', label: 'post twice', kind: 'error', note: 'One of those followers opens the page.', set: { reader: 'hot' } },
    ],
  },
  options: [
    {
      id: 'no-retry',
      text: 'Switch off retries, so that no job runs a second time',
      correct: false,
      why: 'Running a job at most once suits work you can afford to lose, such as a rough usage count. Here a crash would leave the second 2,000 followers without the post for good. Nothing would even report it.',
      flow: {
        label: 'Without a retry, half of the followers never receive the post',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'q', to: 'w', label: 'deliver', kind: 'event', note: 'The queue forgets the job as soon as it hands it out.', tag: { q: 'job gone' } },
          { from: 'w', to: 'store', label: '2,000 entries', kind: 'data', note: 'The machine dies half way.', tag: { w: 'crashed' } },
          { at: 'q', note: 'There is no job left to hand to anyone else.', tag: { store: '2,000 missing' } },
          { from: 'api', to: 'reader', label: 'post missing', kind: 'error', note: 'A follower in the second half never sees it.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'longer-timeout',
      text: 'Wait much longer before handing a job out again',
      correct: false,
      why: 'A longer wait helps when a slow but healthy worker is still busy and its job gets handed out a second time. This worker was dead. The rerun only comes later, and it still starts from the first follower.',
      flow: {
        label: 'The second run starts later and still adds the same entries again',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'w', to: 'store', label: '2,000 entries', kind: 'data', note: 'The machine dies half way, as before.', tag: { w: 'crashed' } },
          { at: 'q', note: 'The job stays hidden for longer, and half the followers wait.', tag: { q: 'long wait' } },
          { from: 'q', to: 'w', label: 'deliver again', kind: 'event', note: 'In the end another worker gets it.', tag: { w: 'second run', q: 'handed out' } },
          { from: 'w', to: 'store', label: '4,000 entries', kind: 'data', note: 'The first 2,000 get another copy.', tag: { store: '2,000 doubles' } },
          { from: 'api', to: 'reader', label: 'post twice', kind: 'error', note: 'The doubles are all still there.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'idempotent',
      text: 'Let adding the same post a second time do nothing',
      correct: true,
      why: 'Let each reader’s list hold a post only once. In an in-memory store such as Redis, a sorted set of post ids does this; in Postgres, use a unique constraint on reader and post with `ON CONFLICT DO NOTHING`. The rerun then passes over the 2,000 entries that exist and adds the 2,000 that are missing. It does not matter where the first run stopped.',
      flow: {
        label: 'The second run skips the entries that exist and adds the missing ones',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'w', to: 'store', label: '2,000 entries', kind: 'data', note: 'The machine dies half way, as before.', tag: { w: 'crashed' } },
          { from: 'q', to: 'w', label: 'deliver again', kind: 'event', note: 'The queue retries, which is what you want.', tag: { w: 'second run' } },
          { from: 'w', to: 'store', label: '4,000 adds', kind: 'data', note: 'The first 2,000 already exist, so those adds do nothing.' },
          { at: 'store', note: 'Each follower now has the post exactly once.', set: { store: 'good' }, tag: { store: 'no doubles' } },
          { from: 'api', to: 'reader', label: 'post once', kind: 'response', note: 'The crash made no difference to what anyone sees.', set: { reader: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'A helper putting your name on a guest list is interrupted, and a second helper starts the list again. If the rule is “each name appears once”, she skips the names already there and adds the rest.',
  costs:
    'The store must check every write against what it holds, which costs a little time and an index to keep. The doubles already there must be removed before the rule can be added. It protects the lists only: a job that also sends a message or a notification needs its own guard.',
  lesson: { track: 'system-design', slug: 'queues' },
  bottleneck: 'reader',
};
