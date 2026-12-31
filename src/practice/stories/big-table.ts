import type { Story } from '../types';
import { deadButtons } from './big-table/dead-buttons';
import { exportCrash } from './big-table/export-crash';
import { halfSorted } from './big-table/half-sorted';
import { lostFilters } from './big-table/lost-filters';
import { slowDeepPages } from './big-table/slow-deep-pages';
import { stutteringRows } from './big-table/stuttering-rows';

export const bigTable: Story = {
  id: 'big-table',
  title: 'The Endless Table',
  topic: 'Data Tables',
  summary: 'Your shop’s staff work all day in one very long table of orders. Six things about it go wrong.',
  intro:
    'The staff of your shop handle orders on one page: plain JavaScript, an Express API and a Postgres database holding 900,000 orders. They scroll, sort, filter, ship and export all day, and the complaints arrive one at a time. All figures here are invented for the story.',
  color: 'frontend',
  scenarios: [slowDeepPages, halfSorted, deadButtons, stutteringRows, lostFilters, exportCrash],
};
