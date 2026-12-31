import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const totals: FlowNode = { id: 'totals', label: 'daily totals', x: 12.5, y: 3.5, w: 4, h: 2, kind: 'db' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'orders, refunds', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };

export const yesterdaysRefund: Scenario = {
  id: 'yesterdays-refund',
  title: 'Money handed back, unseen',
  situation:
    'Shoppers may return goods for 14 days, and refunds are saved in their own table, which the daily totals never read. A day’s total is final after two days, the accountant then files it, and filed figures must never change. The owner checks yesterday’s figure each morning and wants the figures to show the money the shop really keeps.',
  question: 'How should refunds reach the figures?',
  problem: {
    label: 'Daily totals are added up from orders only, so money refunded later never leaves the figures',
    w: 24,
    h: 8,
    nodes: [owner, dash, totals, db],
    hops: [
      { from: 'db', to: 'totals', label: 'orders: €900', kind: 'data', note: 'On 1 June the shop takes €900, and the day’s total is stored.', tag: { totals: '1 June €900' } },
      { at: 'db', note: 'On 8 June a €50 order from 1 June is refunded.', tag: { db: 'refund €50' } },
      { from: 'db', to: 'totals', label: 'orders only', kind: 'data', note: 'The job never looks at refunds, so no total goes down.' },
      { from: 'totals', to: 'dash', label: '€50 too much', kind: 'response', note: 'The figures claim money the shop has already given back.', set: { dash: 'hot' }, tag: { dash: 'too high' } },
      { from: 'dash', to: 'owner', label: 'bank differs', note: 'The bank account does not agree with the dashboard.' },
    ],
  },
  options: [
    {
      id: 'order-day',
      text: 'Subtract each refund from the day on which the order was placed',
      correct: false,
      why: 'This is useful when you want to know how much each day’s sales were worth in the end. But it changes 1 June on 8 June, after the accountant has filed it. The dashboard and the filed figure would then disagree.',
      flow: {
        label: 'The refund is taken from an old day that the accountant has already filed',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, totals, db],
        hops: [
          { from: 'db', to: 'totals', label: '€50 off 1 June', kind: 'data', note: 'The job goes back and lowers a finished day.', tag: { totals: '1 June €850' } },
          { from: 'totals', to: 'dash', label: '1 June: €850', kind: 'response', note: 'A figure from last week has moved.' },
          { from: 'dash', to: 'owner', label: 'filed: €900', kind: 'error', note: 'The accountant’s copy still says €900.', tag: { dash: 'they differ' } },
        ],
      },
    },
    {
      id: 'paid-out-day',
      text: 'Count each refund as a minus amount on the day it is paid out',
      correct: true,
      why: 'A late sale belongs to the hour it was made, but a refund is a new event: give it a negative amount, dated when the money leaves. The job adds it into that day, which is still open, so filed days never move. Over any long period the sum is sales minus refunds.',
      flow: {
        label: 'A refund lowers the total of the day it is paid, and filed days stay as they were',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, totals, db],
        hops: [
          { at: 'db', note: 'The €50 refund is saved with 8 June as its date.', tag: { db: '−€50, 8 June' } },
          { from: 'db', to: 'totals', label: 'sales − refunds', kind: 'data', note: 'The job now reads both tables and nets them for each open day.', tag: { totals: '8 June −€50' } },
          { at: 'totals', note: '1 June stays at €900, exactly as filed.' },
          { from: 'totals', to: 'dash', label: 'net figures', kind: 'response', note: 'The refund shows on the day the money left.', set: { dash: 'good' }, tag: { dash: 'money kept' } },
        ],
      },
    },
    {
      id: 'publish-later',
      text: 'Publish each day’s total only when its 14 days of returns end',
      correct: false,
      why: 'Waiting suits a yearly review, where settled figures matter more than fresh ones. Here the owner needs yesterday’s figure each morning, and the last two weeks would be blank. The job would also still have to start reading refunds.',
      flow: {
        label: 'Holding totals back for 14 days leaves the recent days empty',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, totals, db],
        hops: [
          { at: 'totals', note: 'Every day is held back until returns are closed.', tag: { totals: 'on hold' } },
          { from: 'totals', to: 'dash', label: 'nothing recent', kind: 'error', note: 'The newest figure on show is two weeks old.', tag: { dash: '2 weeks blank' } },
          { from: 'owner', to: 'dash', label: 'yesterday?', note: 'The owner’s morning question has no answer.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shopkeeper does not rub out last week’s page in the cash book when a mug comes back. The refund is written on today’s page as money going out.',
  costs:
    'A day’s figure now means money in minus money out that day, so a quiet day with a big return can even be negative. Show sales and refunds separately as well, and agree the rule with the accountant. Refunds already missed need a one-off entry dated today.',
  lesson: { track: 'system-design', slug: 'design-analytics-dashboard' },
  bottleneck: 'dash',
};
