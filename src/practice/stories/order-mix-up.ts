import type { Story } from '../types';
import { doubleOrders } from './order-mix-up/double-orders';
import { fineButFailed } from './order-mix-up/fine-but-failed';
import { frozenApi } from './order-mix-up/frozen-api';
import { lastItemTwice } from './order-mix-up/last-item-twice';
import { lostEmails } from './order-mix-up/lost-emails';
import { lostInLogs } from './order-mix-up/lost-in-logs';
import { minusThree } from './order-mix-up/minus-three';
import { noConnections } from './order-mix-up/no-connections';
import { oldPhones } from './order-mix-up/old-phones';
import { paidNoStock } from './order-mix-up/paid-no-stock';
import { queryPerRow } from './order-mix-up/query-per-row';
import { twoMidnights } from './order-mix-up/two-midnights';

export const orderMixUp: Story = {
  id: 'order-mix-up',
  title: 'The Order Mix-up',
  topic: 'Backend',
  summary: 'Twelve order problems, from double orders to missing emails. Find the cause behind each one and fix it.',
  intro:
    'You look after the code behind a small online shop: a web app, an Express API and a Postgres database. Twelve complaints and alerts about orders arrive, one after another. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'backend',
  scenarios: [
    doubleOrders,
    lastItemTwice,
    noConnections,
    queryPerRow,
    lostEmails,
    frozenApi,
    paidNoStock,
    oldPhones,
    minusThree,
    fineButFailed,
    lostInLogs,
    twoMidnights,
  ],
};
