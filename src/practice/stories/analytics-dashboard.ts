import type { Story } from '../types';
import { calmAverage } from './analytics-dashboard/calm-average';
import { chartsInLine } from './analytics-dashboard/charts-in-line';
import { doubledRevenue } from './analytics-dashboard/doubled-revenue';
import { lateSales } from './analytics-dashboard/late-sales';
import { rawCount } from './analytics-dashboard/raw-count';
import { visitorSum } from './analytics-dashboard/visitor-sum';

export const analyticsDashboard: Story = {
  id: 'analytics-dashboard',
  title: 'The Wrong Numbers',
  topic: 'Analytics',
  summary: 'The owner runs the shop from one sales dashboard. It is slow, late or wrong, and you have to find out why.',
  intro:
    'The owner of an online shop, which also has a market stall, runs the business from one sales dashboard: a web page, an Express API and a Postgres database. Six complaints arrive, one at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'python',
  scenarios: [rawCount, chartsInLine, doubledRevenue, visitorSum, lateSales, calmAverage],
};
