import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const sales: FlowNode = { id: 'sales', label: 'sales counts', sub: 'one per minute', x: 0.3, y: 3, w: 4.4, h: 2, kind: 'plain' };
const job: FlowNode = { id: 'job', label: 'report job', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'worker' };
const result: FlowNode = { id: 'result', label: 'best start', x: 19, y: 3, w: 4.2, h: 2, kind: 'plain' };

export const bestDay: Scenario = {
  id: 'best-day',
  title: 'The busiest 24 hours',
  situation:
    'For each of 200 products, a report finds the 24 hours of the year with the most sales, and it needs the exact minute they start, which can be any minute. The data is one sales count for each of the year’s 525,600 minutes, zeros included. For every possible start, the job adds up the next 1,440 counts from nothing, and the report takes about 25 minutes.',
  question: 'How do you speed it up and keep the answer exact?',
  problem: {
    label: 'The job adds up 1,440 minutes afresh for each of over half a million starting points',
    w: 24,
    h: 10.5,
    nodes: [sales, job, result],
    hops: [
      { from: 'sales', to: 'job', label: 'minutes 1-1440', kind: 'data', note: 'The job adds up the first 24 hours.' },
      { from: 'sales', to: 'job', label: 'minutes 2-1441', kind: 'data', note: 'For the next start it adds 1,440 numbers again, nearly all the same ones.' },
      { at: 'job', note: 'With 524,161 starts that is about 755 million additions for one product.', set: { job: 'hot' }, tag: { job: '755M each' } },
      { from: 'job', to: 'result', label: 'after 25 min', kind: 'error', note: 'For 200 products it is about 151 billion, far too slow.' },
    ],
  },
  options: [
    {
      id: 'running-sum',
      text: 'Carry the total on: add one minute, drop one',
      correct: true,
      why: 'Moving the start by one minute changes only two counts: one enters the 24 hours and one leaves. So after the first sum, each start costs two steps. That is about 1 million per product and 210 million for all 200, a few seconds, with the same answer.',
      flow: {
        label: 'The job keeps one running total and updates it with the minute that enters and the one that leaves',
        w: 24,
        h: 10.5,
        nodes: [sales, { ...job, tone: 'hot' }, result, { id: 'window', label: '24-hour total', sub: 'and the best', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'sales', to: 'job', label: 'first 1,440', kind: 'data', note: 'The first 24 hours are added up once.' },
          { from: 'job', to: 'window', label: 'keep the sum', note: 'The total is remembered.' },
          { from: 'sales', to: 'job', label: 'one in, one out', kind: 'data', note: 'Each later start needs one addition and one subtraction.' },
          { from: 'job', to: 'window', label: 'update, compare', note: 'If the new total beats the best, note its starting minute.', set: { job: 'good' }, tag: { job: '2 steps each' } },
          { from: 'job', to: 'result', label: 'exact minute', kind: 'response', note: 'All 200 products take about 210 million steps in all.' },
        ],
      },
    },
    {
      id: 'calendar-days',
      text: 'Add up whole calendar days from midnight',
      correct: false,
      why: 'Daily totals are quick and fine for a chart of sales per day. The busiest 24 hours may run from noon to noon, and then a calendar day splits them in two. The report would then name the wrong start.',
      flow: {
        label: 'Calendar days are fast to add up but cut a busy stretch that crosses midnight in two',
        w: 24,
        h: 10.5,
        nodes: [sales, { ...job, tone: 'hot' }, result],
        hops: [
          { from: 'sales', to: 'job', label: '365 days', kind: 'data', note: 'Only midnight to midnight is added up, which is fast.' },
          { at: 'job', note: 'A rush from one evening into the next morning is split between two days.', tag: { job: 'rush cut' } },
          { from: 'job', to: 'result', label: 'a midnight', kind: 'error', note: 'The answer can only ever start at 00:00, so it is not what was asked.', tag: { result: 'wrong' } },
        ],
      },
    },
    {
      id: 'every-hour',
      text: 'Try only the starts on each full hour',
      correct: false,
      why: 'This cuts the work to about a sixtieth and is good enough for a rough picture. The report needs the exact minute. The best stretch can start at 11:37, and only 11:00 and 12:00 would be tried.',
      flow: {
        label: 'Trying only full hours is much faster but can miss the best starting minute',
        w: 24,
        h: 10.5,
        nodes: [sales, { ...job, tone: 'hot' }, result],
        hops: [
          { from: 'sales', to: 'job', label: 'hourly starts', kind: 'data', note: 'About 8,700 starts are added up in place of 524,161.' },
          { at: 'job', note: 'The job is now quick, but 59 of every 60 starts are skipped.', tag: { job: 'most skipped' } },
          { from: 'job', to: 'result', label: 'near miss', kind: 'error', note: 'The true best start, such as 11:37, is never tested.', tag: { result: 'not exact' } },
        ],
      },
    },
  ],
  explainSimply:
    'You want to know how many cars passed in the last hour, minute after minute. You do not recount the hour: you add the cars of the new minute and take away those of the minute that dropped off.',
  costs:
    'It relies on a count for every minute, zeros included, or the 24 hours will not be 24 hours. A slip by one in which minute leaves spoils every later total, so test it against the slow version on a small sample.',
  lesson: { track: 'generic-cs', slug: 'sliding-window' },
  bottleneck: 'job',
};
