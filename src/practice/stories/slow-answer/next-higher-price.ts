import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const feed: FlowNode = { id: 'feed', label: 'price readings', sub: '500,000', x: 0.3, y: 3, w: 4.4, h: 2, kind: 'plain' };
const job: FlowNode = { id: 'job', label: 'history job', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'worker' };
const out: FlowNode = { id: 'out', label: 'answers', sub: 'one per reading', x: 19, y: 3, w: 4.4, h: 2, kind: 'plain' };

export const nextHigherPrice: Scenario = {
  id: 'next-higher-price',
  title: 'Waiting for the price to climb',
  situation:
    'For each of 500,000 price readings, taken one a minute, a job must find the next later reading with a strictly higher price, or report that there is none. It scans forward from each reading, and because the price mostly slides down between rare restocks, many scans run for days of readings or right to the end. The job takes nearly 3 minutes.',
  question: 'How do you speed it up and keep every answer right?',
  problem: {
    label: 'From every reading the job scans forward until it meets a higher price',
    w: 24,
    h: 10.5,
    nodes: [feed, job, out],
    hops: [
      { from: 'feed', to: 'job', label: 'scan from 1', kind: 'data', note: 'From the first reading it walks on until the price is higher.' },
      { from: 'feed', to: 'job', label: 'scan from 2', kind: 'data', note: 'From the second it walks over much the same readings again.' },
      { at: 'job', note: 'In all that is over 16 billion readings looked at.', set: { job: 'hot' }, tag: { job: '16B looks' } },
      { from: 'job', to: 'out', label: 'after 3 min', kind: 'error', note: 'The answers are right, but slow to arrive.' },
    ],
  },
  options: [
    {
      id: 'by-price',
      text: 'Sort the readings by price and look one place on',
      correct: false,
      why: 'In a list sorted by price, the neighbour is the next price up, which answers “what is just above this price?”. The question is about the next time, not the next price. That neighbour may well be from an earlier day.',
      flow: {
        label: 'Sorting by price loses the order in time, so the neighbour is often the wrong reading',
        w: 24,
        h: 10.5,
        nodes: [feed, { ...job, tone: 'hot' }, out],
        hops: [
          { from: 'feed', to: 'job', label: 'sort by price', kind: 'data', note: 'The readings are reordered from low to high.' },
          { at: 'job', note: 'The next one up can be from long before this reading.', tag: { job: 'time lost' } },
          { from: 'job', to: 'out', label: 'wrong times', kind: 'error', note: 'Many answers point into the past.', tag: { out: 'wrong' } },
        ],
      },
    },
    {
      id: 'stack',
      text: 'Stack the waiting ones until a price beats them',
      correct: true,
      why: 'This is a monotonic stack. Read the prices once: each new one answers every waiting reading on top of the stack that is lower, then waits itself. A reading is added once and removed at most once, about a million stack moves in all.',
      flow: {
        label: 'Each new price answers the lower readings waiting on top of the stack and then joins it',
        w: 24,
        h: 10.5,
        nodes: [feed, { ...job, tone: 'hot' }, out, { id: 'pile', label: 'stack', sub: 'no answer yet', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'feed', to: 'job', label: 'next price', kind: 'data', note: 'The job reads each price exactly once.' },
          { from: 'job', to: 'pile', label: 'lower? pop', note: 'The lowest waiting price is on top, so it stops at the first one not lower.' },
          { from: 'job', to: 'out', label: 'answers', kind: 'response', note: 'Every popped reading has just found its next higher price.' },
          { from: 'job', to: 'pile', label: 'push new', kind: 'data', note: 'The new reading now waits for its own answer.' },
          { at: 'job', note: 'Whatever is left at the end has no higher price later.', set: { job: 'good' }, tag: { job: 'under 1 s' } },
        ],
      },
    },
    {
      id: 'short-look',
      text: 'Look no further than the next 1,000 readings',
      correct: false,
      why: 'A cap makes the job much quicker and is fine if only the near future matters. Here many answers lie further off than 1,000 minutes. Those readings would be reported as never beaten.',
      flow: {
        label: 'A limit on the scan is faster but gives up on answers that are further away',
        w: 24,
        h: 10.5,
        nodes: [feed, { ...job, tone: 'hot' }, out],
        hops: [
          { from: 'feed', to: 'job', label: '1,000 at most', kind: 'data', note: 'Each scan stops after 1,000 readings.' },
          { at: 'job', note: 'A higher price two days later is never seen.', tag: { job: 'gave up' } },
          { from: 'job', to: 'out', label: 'false “none”', kind: 'error', note: 'The job says no higher price came, although one did.', tag: { out: 'wrong' } },
        ],
      },
    },
  ],
  explainSimply:
    'People wait in a line, each for someone taller to walk past. When a tall person arrives, everyone shorter at the back of the line gets their answer and leaves, and nobody is asked twice.',
  costs:
    'The stack can hold a large part of the 500,000 readings during a long fall. If new readings keep arriving, a waiting one has no answer until a higher price actually comes.',
  lesson: { track: 'generic-cs', slug: 'monotonic-stack' },
  bottleneck: 'job',
};
