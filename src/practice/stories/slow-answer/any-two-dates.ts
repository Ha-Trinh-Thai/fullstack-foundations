import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const counts: FlowNode = { id: 'counts', label: 'order counts', sub: 'one per minute', x: 0.3, y: 3, w: 4.4, h: 2, kind: 'plain' };
const job: FlowNode = { id: 'job', label: 'report job', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'worker' };
const report: FlowNode = { id: 'report', label: 'report', sub: '50,000 answers', x: 19, y: 3, w: 4.4, h: 2, kind: 'plain' };

export const anyTwoDates: Scenario = {
  id: 'any-two-dates',
  title: 'Sales between any two moments',
  situation:
    'A report asks 50,000 questions of the form “how many orders from this minute to that one?”, with start and end scattered at random over three years, so questions hardly ever repeat. The job holds the 1,576,800 per-minute order counts in memory, unchanged while it runs, and adds up each range one minute at a time, about 525,000 on average. It takes over 4 minutes and must take under 1 second.',
  question: 'How do you make each question cheap to answer?',
  problem: {
    label: 'Every question adds up its own range of minutes from nothing',
    w: 24,
    h: 10.5,
    nodes: [counts, job, report],
    hops: [
      { from: 'counts', to: 'job', label: 'one range', kind: 'data', note: 'For the first question the job adds every minute in its range.' },
      { from: 'counts', to: 'job', label: 'next range', kind: 'data', note: 'The next question adds many of the same minutes again.' },
      { at: 'job', note: '50,000 ranges of about 525,000 minutes make some 26 billion additions.', set: { job: 'hot' }, tag: { job: '26B adds' } },
      { from: 'job', to: 'report', label: 'after 4 min', kind: 'error', note: 'The answers are right but far too late.' },
    ],
  },
  options: [
    {
      id: 'slide',
      text: 'Slide each total on to the next question',
      correct: false,
      why: 'Sliding a total, by adding and removing minutes at the ends, is very good when each range is near the last one. These are scattered. Even with the questions sorted by start, the ends jump about, and it stays at around 3 minutes. A much cleverer order of questions still needs about 3 seconds, which is over the limit.',
      flow: {
        label: 'Moving a total from one scattered range to the next still means long walks',
        w: 24,
        h: 10.5,
        nodes: [counts, { ...job, tone: 'hot' }, report],
        hops: [
          { at: 'job', note: 'The questions are sorted by their start.', tag: { job: 'sorted' } },
          { from: 'counts', to: 'job', label: 'move both ends', kind: 'data', note: 'The start creeps forward, but the end leaps back and forth.' },
          { from: 'job', to: 'report', label: 'about 3 min', kind: 'error', note: 'Far more than 1 second.', tag: { job: 'long jumps' } },
        ],
      },
    },
    {
      id: 'four-cores',
      text: 'Share the questions among four CPU cores',
      correct: false,
      why: 'Four cores help when the work splits cleanly, as it does here. At best that is a quarter of the time, a little over a minute. The 26 billion additions are all still made.',
      flow: {
        label: 'Four cores share the same additions and are still much too slow',
        w: 24,
        h: 10.5,
        nodes: [counts, { ...job, tone: 'hot' }, report],
        hops: [
          { at: 'job', note: 'The job starts four workers with 12,500 questions each.', tag: { job: '4 workers' } },
          { from: 'counts', to: 'job', label: 'same ranges', kind: 'data', note: 'Each one still adds its ranges minute by minute.' },
          { from: 'job', to: 'report', label: 'over 1 min', kind: 'error', note: 'That is more than sixty times the limit.', tag: { job: 'still slow' } },
        ],
      },
    },
    {
      id: 'running-totals',
      text: 'Store running totals and subtract two of them',
      correct: true,
      why: 'These are prefix sums: one pass stores, for every minute, the total of all minutes before it. A range is then the total up to just after its end minus the total up to its start. That is 1.6 million steps to build and a handful per question, well under a second.',
      flow: {
        label: 'One pass builds running totals and each question becomes one subtraction',
        w: 24,
        h: 10.5,
        nodes: [counts, { ...job, tone: 'hot' }, report, { id: 'totals', label: 'running totals', sub: 'starts at 0', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'counts', to: 'job', label: 'read once', kind: 'data', note: 'The job walks the counts a single time.' },
          { from: 'job', to: 'totals', label: 'store totals', kind: 'data', note: 'Each entry is the one before plus one minute.' },
          { from: 'totals', to: 'job', label: 'two entries', note: 'A question reads the entry after its last minute and the one at its first.' },
          { at: 'job', note: 'One subtraction gives the answer, however long the range.', set: { job: 'good' }, tag: { job: 'under 1 s' } },
          { from: 'job', to: 'report', label: '50,000 answers', kind: 'response', note: 'The report is ready well inside the limit.' },
        ],
      },
    },
  ],
  explainSimply:
    'A car’s mileage counter shows the total distance so far. To know how far one trip was, you do not add up every street: you subtract the reading at the start from the reading at the end.',
  costs:
    'It needs a second list as long as the first, about 1.6 million numbers. If an old minute is corrected, every total after it must be rebuilt, and it is easy to be one minute off at the ends, so test short ranges.',
  lesson: { track: 'generic-cs', slug: 'prefix-sums' },
  bottleneck: 'job',
};
