import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'timings', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };

export const calmAverage: Scenario = {
  id: 'calm-average',
  title: 'A calm panel, angry shoppers',
  situation:
    'The dashboard says checkout takes 0.9 seconds on average over the last hour, yet shoppers complain of long waits. Of every 100 checkouts, 90 take 0.3 seconds and 10 take 6 seconds. That mix is the same every minute of the day.',
  question: 'What do you change so that the panel reveals the problem?',
  problem: {
    label: 'The average of many fast and a few very slow checkouts looks acceptable on the panel',
    w: 24,
    h: 8,
    nodes: [owner, dash, api, db],
    hops: [
      { from: 'dash', to: 'api', label: 'checkout time?', note: 'The panel asks how long checkout takes.' },
      { from: 'api', to: 'db', label: 'last hour', note: 'Every checkout time of the hour is read.' },
      { from: 'db', to: 'api', label: '90 fast, 10 slow', kind: 'response', note: 'Out of every 100, 90 took 0.3 seconds and 10 took 6 seconds.' },
      { at: 'api', note: 'The sum is 27 + 60 = 87 seconds, which over 100 checkouts is 0.87.', tag: { api: 'mean 0.87 s' } },
      { from: 'api', to: 'dash', label: '0.9 s', kind: 'response', note: 'No checkout took about 0.9 seconds, and the panel hides the 6 second ones.', set: { dash: 'hot' }, tag: { dash: 'looks fine' } },
    ],
  },
  options: [
    {
      id: 'p95',
      text: 'Show the time that 95 of every 100 checkouts stay within (p95)',
      correct: true,
      why: 'Sort the times and take the one 95% of the way up, called p95. With 10 slow checkouts in 100, that one is a slow one, so the panel reads 6 seconds. It shows the pain without making checkout any faster.',
      flow: {
        label: 'The panel shows the 95th percentile of checkout times, which is 6 seconds',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'last hour', note: 'The same times are read.' },
          { at: 'api', note: 'Sorted from fastest to slowest, number 95 of 100 falls among the 6 second checkouts.', tag: { api: 'sorted' } },
          { from: 'api', to: 'dash', label: 'p95: 6 s', kind: 'response', note: 'The panel now shows what the unhappy shoppers feel.', set: { dash: 'good' }, tag: { dash: 'p95 6 s' } },
          { from: 'dash', to: 'owner', label: 'fix checkout', note: 'Checkout is still slow, but now there is a number to work on.' },
        ],
      },
    },
    {
      id: 'one-minute',
      text: 'Average the checkouts of the last minute, not the last hour',
      correct: false,
      why: 'A short window helps to catch a brief spike that an hour would smooth away. This slowness is steady: every minute has the same 90 fast and 10 slow checkouts, so every minute averages 0.87 seconds.',
      flow: {
        label: 'A one minute average shows the same figure as the hourly one',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'last minute', note: 'Only the newest checkouts are read.' },
          { from: 'db', to: 'api', label: 'same mix', kind: 'response', note: 'Nine in ten are fast and one in ten is slow, as always.' },
          { from: 'api', to: 'dash', label: '0.9 s', kind: 'response', note: 'The fast ones still dilute the slow ones.', tag: { dash: 'still 0.9 s' } },
        ],
      },
    },
    {
      id: 'drop-slowest',
      text: 'Leave the slowest tenth out of the average, as rare accidents',
      correct: false,
      why: 'Trimming can stop a few broken measurements from distorting a figure. These are not rare accidents: they are one checkout in ten, all day, and they belong to the very shoppers who complain.',
      flow: {
        label: 'Removing the slowest tenth makes the panel show 0.3 seconds',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'last hour', note: 'The same times are read.' },
          { at: 'api', note: 'The 10 slowest of every 100 are thrown away, which is all the 6 second ones.', tag: { api: 'slow ones gone' } },
          { from: 'api', to: 'dash', label: '0.3 s', kind: 'response', note: 'The panel looks better than ever while the complaints go on.', tag: { dash: '0.3 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'If nine buses come on time and the tenth is very late, the average delay sounds small, but someone stood in the rain. Asking “how long did the worst-served riders wait?” shows that person.',
  costs:
    'A percentile needs the individual times or a summary built for it, and you cannot average p95 figures from several servers or minutes. It also misses trouble that hits fewer than 5 in 100, so keep an eye on p99 as well.',
  lesson: { track: 'system-design', slug: 'latency-throughput' },
  bottleneck: 'dash',
};
