import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };
const tablet: FlowNode = { id: 'tablet', label: 'stall tablet', x: 12, y: 8.2, w: 4.5, h: 2, kind: 'client' };

export const lateSales: Scenario = {
  id: 'late-sales',
  title: 'Nothing sold until two o’clock',
  situation:
    'The shop’s market stall records sales on a tablet, which has no signal inside the hall until 14:00. All morning the chart shows no stall sales, then a tall peak at 14:00. The tablet stamps each sale with the moment it was paid, but the chart counts it in the hour it reached the API.',
  question: 'The chart should show when the stall really sold. What do you change?',
  problem: {
    label: 'Morning sales wait on the tablet and are all counted in the 14:00 hour when they arrive',
    w: 24,
    h: 11,
    nodes: [owner, dash, api, db, tablet],
    hops: [
      { at: 'tablet', note: 'The stall sells all morning. With no signal, the sales stay on the tablet.', tag: { tablet: 'no signal' } },
      { from: 'api', to: 'dash', label: 'stall: nothing', kind: 'response', note: 'The server has heard of no stall sales, so the chart shows none.', tag: { dash: 'empty morning' } },
      { from: 'tablet', to: 'api', label: 'all sales, 14:00', note: 'The signal returns and the whole morning arrives in one go.', tag: { tablet: 'sent' } },
      { from: 'api', to: 'db', label: 'count at 14:00', kind: 'data', note: 'Each sale is counted in the hour it arrived, not the hour it happened.' },
      { from: 'api', to: 'dash', label: 'huge 14:00', kind: 'response', note: 'The owner sees a rush that never took place.', set: { dash: 'hot' }, tag: { dash: 'false peak' } },
      { from: 'dash', to: 'owner', label: 'staff up at 14?', note: 'Plans made from this chart would put people on the stall at the wrong time.' },
    ],
  },
  options: [
    {
      id: 'by-sale-time',
      text: 'File each sale at the time it was made, even in a past hour',
      correct: true,
      why: 'Group by the stamp on the sale, and when late sales arrive, recalculate the hours they belong to. At 14:00 the morning fills in where it happened and the false peak goes. Until then the chart still cannot know about those sales, so mark recent stall figures as incomplete.',
      flow: {
        label: 'Late sales are counted in the hours they were made and the chart is corrected',
        w: 24,
        h: 11,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db, tablet],
        hops: [
          { from: 'tablet', to: 'api', label: 'all sales, 14:00', note: 'The sales still arrive late, because there was no signal.' },
          { from: 'api', to: 'db', label: 'save both times', kind: 'data', note: 'Each sale keeps the moment it was paid, next to the moment it arrived.' },
          { at: 'db', note: 'The totals for the morning hours are worked out again and overwritten.', tag: { db: 'hours redone' } },
          { from: 'db', to: 'api', label: 'corrected hours', kind: 'response', note: 'A sale from 10:00 now sits under 10:00.' },
          { from: 'api', to: 'dash', label: 'true morning', kind: 'response', note: 'The chart changes after the fact, and now matches the real day.', set: { dash: 'good' }, tag: { dash: 'morning filled' } },
        ],
      },
    },
    {
      id: 'send-often',
      text: 'Make the tablet try to send every few seconds, not every minute',
      correct: false,
      why: 'Sending often shortens the delay when the connection is patchy. In the hall there is no signal at all until 14:00, so every attempt fails and the sales arrive at the same time as before.',
      flow: {
        label: 'The tablet retries every few seconds but nothing leaves the hall before 14:00',
        w: 24,
        h: 11,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db, tablet],
        hops: [
          { at: 'tablet', note: 'The tablet tries again and again, with no signal to send on.', tag: { tablet: 'every try fails' } },
          { from: 'api', to: 'dash', label: 'stall: nothing', kind: 'response', note: 'The morning stays empty.' },
          { from: 'tablet', to: 'api', label: 'all sales, 14:00', note: 'The first try that works is still at 14:00.', tag: { tablet: 'sent' } },
          { from: 'api', to: 'dash', label: 'huge 14:00', kind: 'response', note: 'The same false peak appears.', tag: { dash: 'false peak' } },
        ],
      },
    },
    {
      id: 'spread-peak',
      text: 'Take the 14:00 peak and share it out evenly over the morning',
      correct: false,
      why: 'Smoothing can make a noisy line easier to read when the total is what matters. Here it invents sales: the real busy and quiet hours are known from the stamps and would be thrown away.',
      flow: {
        label: 'The peak is spread over the morning as made-up equal sales',
        w: 24,
        h: 11,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db, tablet],
        hops: [
          { from: 'tablet', to: 'api', label: 'all sales, 14:00', note: 'The sales arrive as before.' },
          { at: 'api', note: 'The API divides them equally between the morning hours.', tag: { api: 'equal shares' } },
          { from: 'api', to: 'dash', label: 'flat morning', kind: 'response', note: 'Every hour looks alike, even one when nothing was sold.', tag: { dash: 'invented' } },
          { from: 'dash', to: 'owner', label: 'steady day?', note: 'The owner believes a pattern that nobody measured.' },
        ],
      },
    },
  ],
  explainSimply:
    'A postcard that arrives on Friday but was written on Monday belongs in Monday’s page of your diary. You go back and add it there, instead of pretending it all happened when the post came.',
  costs:
    'Past figures can change after someone has looked at them, and a late hour must be recalculated, with each sale carrying an id so a resend is not counted twice. It also trusts the tablet’s clock, so keep that clock set automatically: a wrong clock files sales in the wrong hour.',
  lesson: { track: 'system-design', slug: 'batch-stream' },
  bottleneck: 'dash',
};
