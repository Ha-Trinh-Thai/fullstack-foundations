import type { Story } from '../types';
import { hangingPayments } from './sale-day/hanging-payments';
import { noisyClient } from './sale-day/noisy-client';
import { oneBusyServer } from './sale-day/one-busy-server';
import { randomLogouts } from './sale-day/random-logouts';
import { samePages } from './sale-day/same-pages';
import { slowOrders } from './sale-day/slow-orders';

export const saleDay: Story = {
  id: 'sale-day',
  title: 'Sale Day',
  topic: 'System Design',
  summary: 'Your small online shop runs a big sale. Six things go wrong, and you decide what to do.',
  intro:
    'You look after a small online shop: a web app, an Express API and a Postgres database. Today is the big sale, and trouble arrives one problem at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'system-design',
  scenarios: [oneBusyServer, randomLogouts, slowOrders, samePages, hangingPayments, noisyClient],
};
