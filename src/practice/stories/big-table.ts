import type { Story } from '../types';
import { deadButtons } from './big-table/dead-buttons';
import { exportCrash } from './big-table/export-crash';
import { extraCent } from './big-table/extra-cent';
import { falseSaved } from './big-table/false-saved';
import { halfSorted } from './big-table/half-sorted';
import { lostFilters } from './big-table/lost-filters';
import { lostHeadings } from './big-table/lost-headings';
import { namelessCells } from './big-table/nameless-cells';
import { slowDeepPages } from './big-table/slow-deep-pages';
import { slowTick } from './big-table/slow-tick';
import { stutteringRows } from './big-table/stuttering-rows';
import { wrongTicks } from './big-table/wrong-ticks';

export const bigTable: Story = {
  id: 'big-table',
  title: 'The Endless Table',
  topic: 'Data Tables',
  summary: 'Your shop’s staff work all day in one very long table of orders. Twelve things about it go wrong.',
  intro:
    'The staff of your shop handle orders on one page: plain JavaScript with some newer parts in React, an Express API and a Postgres database holding 900,000 orders. They scroll, sort, filter, tick, edit, ship and export all day, and the complaints arrive one at a time. All figures here are invented for the story.',
  color: 'frontend',
  scenarios: [
    slowDeepPages,
    halfSorted,
    deadButtons,
    stutteringRows,
    lostFilters,
    exportCrash,
    wrongTicks,
    slowTick,
    extraCent,
    namelessCells,
    lostHeadings,
    falseSaved,
  ],
};
