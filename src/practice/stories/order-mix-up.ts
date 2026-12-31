import type { Story } from '../types';
import { doubleOrders } from './order-mix-up/double-orders';
import { frozenApi } from './order-mix-up/frozen-api';
import { lastItemTwice } from './order-mix-up/last-item-twice';
import { lostEmails } from './order-mix-up/lost-emails';
import { noConnections } from './order-mix-up/no-connections';
import { queryPerRow } from './order-mix-up/query-per-row';

export const orderMixUp: Story = {
  id: 'order-mix-up',
  title: 'The Order Mix-up',
  topic: 'Backend',
  summary: 'Orders double, stock goes wrong and emails vanish. Find the cause in the API and fix it.',
  intro:
    'You look after the code behind a small online shop: a web app, an Express API and a Postgres database. Complaints about orders keep arriving, one after another. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'backend',
  scenarios: [doubleOrders, lastItemTwice, noConnections, queryPerRow, lostEmails, frozenApi],
};
