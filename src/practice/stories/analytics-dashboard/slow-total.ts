import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };

export const slowTotal: Scenario = {
  id: 'slow-total',
  title: 'The year chart crawls',
  situation:
    'A new chart shows, for each of the 365 days of this year, the revenue from 1 January up to that day. Its query reads the orders again from 1 January for every day, about 365 million rows in all, although the year has only 2 million orders, which all fit in memory. It takes 90 seconds, and the owner wants every day on screen within 3.',
  question: 'How do you make this chart fast enough?',
  problem: {
    label: 'For each day of the year the query adds up all orders since 1 January again',
    w: 24,
    h: 8,
    nodes: [owner, dash, api, db],
    hops: [
      { from: 'owner', to: 'dash', label: 'open chart', note: 'The owner opens the year view.' },
      { from: 'dash', to: 'api', label: 'year so far?', note: 'The chart needs one figure for each day.' },
      { from: 'api', to: 'db', label: '365 sums', kind: 'data', note: 'Day 2 reads day 1 again, day 3 reads days 1 and 2 again, and so on.', tag: { db: '365M rows' } },
      { from: 'db', to: 'api', label: '365 figures', kind: 'response', note: 'The last sums each read almost the whole year.', tag: { db: '90 s' } },
      { from: 'api', to: 'dash', label: 'at last', kind: 'response', note: 'The chart appears after a minute and a half.', set: { dash: 'hot' }, tag: { dash: '90 s' } },
    ],
  },
  options: [
    {
      id: 'date-index',
      text: 'Add an index on the order date, which also holds each amount',
      correct: false,
      why: 'Such an index is great for a short slice, such as one day’s revenue, and can spare reading the table. Here each sum still has to go through every entry since 1 January. That is still hundreds of millions of entries in all.',
      flow: {
        label: 'An index makes each entry cheaper to read but all 365 sums remain',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { at: 'db', note: 'The new index holds date and amount together.', tag: { db: 'new index' } },
          { from: 'api', to: 'db', label: '365 sums', kind: 'data', note: 'The query asks for the same 365 overlapping sums.', tag: { db: '365M entries' } },
          { from: 'api', to: 'dash', label: 'still slow', kind: 'response', note: 'Smaller entries help somewhat, but nowhere near enough to meet 3 seconds.', tag: { dash: 'far over 3 s' } },
        ],
      },
    },
    {
      id: 'weekly-points',
      text: 'Show one point for each week instead of one for each day',
      correct: false,
      why: 'Fewer points make a chart easier to read and cut the work to 52 sums. That is still about 50 million rows, around 13 seconds. It also drops the daily detail the owner asked for.',
      flow: {
        label: 'Weekly points reduce the work to about a seventh, which is still too slow',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'dash', to: 'api', label: '52 weeks?', note: 'The chart now asks for a figure per week.' },
          { from: 'api', to: 'db', label: '52 sums', kind: 'data', note: 'Each sum still starts again at 1 January.', tag: { db: '50M rows' } },
          { from: 'api', to: 'dash', label: '52 points', kind: 'response', note: 'Faster, but far from 3 seconds, and the days are gone.', tag: { dash: 'about 13 s' } },
        ],
      },
    },
    {
      id: 'window',
      text: 'Sum each day once and let a window function carry it forward',
      correct: true,
      why: 'First group this year’s orders into one row per day. Then `sum(day_total) OVER (ORDER BY day ROWS UNBOUNDED PRECEDING)` adds each row to what came before. The 2 million orders are read once, from memory, which should take about a second.',
      flow: {
        label: 'One query groups the year into days and keeps a running sum across them',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'one query', kind: 'data', note: 'A first step, written with `WITH`, makes one row per day.' },
          { at: 'db', note: 'The orders are read once and folded into 365 rows.', tag: { db: '2M rows, once' } },
          { at: 'db', note: 'Going down the days in order, each figure is the one before plus that day.', tag: { db: '365 days' } },
          { from: 'db', to: 'api', label: '365 figures', kind: 'response', note: 'The same numbers come back as before.' },
          { from: 'api', to: 'dash', label: 'year so far', kind: 'response', note: 'Every day is on the chart, well inside 3 seconds.', set: { dash: 'good' }, tag: { dash: 'about 1 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'To fill the balance column in a savings book, you do not add up every deposit again on each line. You take the balance on the line above and add today’s amount.',
  costs:
    'The query is less obvious to read for someone new to window functions. A day with no orders has no row, so add the missing dates (for example with `generate_series`) if the chart needs them. It still reads the whole year each time, which a stored table of daily totals would avoid.',
  lesson: { track: 'backend', slug: 'sql-window-functions' },
  bottleneck: 'dash',
};
