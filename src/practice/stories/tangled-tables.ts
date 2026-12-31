import type { Story } from '../types';
import { commaList } from './tangled-tables/comma-list';
import { crossedLocks } from './tangled-tables/crossed-locks';
import { frozenByIndex } from './tangled-tables/frozen-by-index';
import { halfImport } from './tangled-tables/half-import';
import { ignoredIndex } from './tangled-tables/ignored-index';
import { indexOrder } from './tangled-tables/index-order';
import { latestOrder } from './tangled-tables/latest-order';
import { missingCustomers } from './tangled-tables/missing-customers';
import { ninetyColumns } from './tangled-tables/ninety-columns';
import { nobodyFound } from './tangled-tables/nobody-found';
import { overwrittenEdit } from './tangled-tables/overwritten-edit';
import { rewrittenOrders } from './tangled-tables/rewritten-orders';

export const tangledTables: Story = {
  id: 'tangled-tables',
  title: 'The Tangled Tables',
  topic: 'SQL & data modelling',
  summary: 'The shop’s tables grew quickly and now hurt: slow pages, lost changes and figures nobody can trust.',
  intro:
    'The shop’s Postgres tables were put together in a hurry and have grown fast. You look after the web app, the API and the database, and the complaints arrive one at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'backend',
  scenarios: [
    indexOrder,
    crossedLocks,
    overwrittenEdit,
    latestOrder,
    commaList,
    rewrittenOrders,
    nobodyFound,
    missingCustomers,
    frozenByIndex,
    ignoredIndex,
    ninetyColumns,
    halfImport,
  ],
};
