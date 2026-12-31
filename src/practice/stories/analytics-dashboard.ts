import type { Story } from '../types';
import { calmAverage } from './analytics-dashboard/calm-average';
import { chartsInLine } from './analytics-dashboard/charts-in-line';
import { countedTwice } from './analytics-dashboard/counted-twice';
import { doubledRevenue } from './analytics-dashboard/doubled-revenue';
import { lateSales } from './analytics-dashboard/late-sales';
import { rawCount } from './analytics-dashboard/raw-count';
import { reportHurtsShop } from './analytics-dashboard/report-hurts-shop';
import { slowTotal } from './analytics-dashboard/slow-total';
import { todayIsFull } from './analytics-dashboard/today-is-full';
import { tooManyLines } from './analytics-dashboard/too-many-lines';
import { visitorSum } from './analytics-dashboard/visitor-sum';
import { yesterdaysRefund } from './analytics-dashboard/yesterdays-refund';

export const analyticsDashboard: Story = {
  id: 'analytics-dashboard',
  title: 'The Wrong Numbers',
  topic: 'Analytics',
  summary: 'The owner runs the shop from one sales dashboard. It is slow, late or wrong, and you have to find out why.',
  intro:
    'The owner of an online shop, which also has a market stall, runs the business from one sales dashboard: a web page, an Express API and a Postgres database, with a few helpers around them as the shop grows. Twelve complaints arrive, one at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'python',
  scenarios: [
    rawCount,
    chartsInLine,
    doubledRevenue,
    visitorSum,
    lateSales,
    calmAverage,
    countedTwice,
    reportHurtsShop,
    todayIsFull,
    tooManyLines,
    slowTotal,
    yesterdaysRefund,
  ],
};
