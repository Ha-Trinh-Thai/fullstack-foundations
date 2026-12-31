import type { Story } from '../types';
import { cacheStampede } from './sale-day/cache-stampede';
import { emailBacklog } from './sale-day/email-backlog';
import { hangingPayments } from './sale-day/hanging-payments';
import { hotProduct } from './sale-day/hot-product';
import { imageFlood } from './sale-day/image-flood';
import { noisyClient } from './sale-day/noisy-client';
import { oneBusyServer } from './sale-day/one-busy-server';
import { randomLogouts } from './sale-day/random-logouts';
import { samePages } from './sale-day/same-pages';
import { sickServer } from './sale-day/sick-server';
import { slowOrders } from './sale-day/slow-orders';
import { vanishingOrder } from './sale-day/vanishing-order';

export const saleDay: Story = {
  id: 'sale-day',
  title: 'Sale Day',
  topic: 'System Design',
  summary: 'Your small online shop runs a big sale. Twelve things go wrong over two days, and you decide what to do.',
  intro:
    'You look after a small online shop: a web app, an Express API and a Postgres database. First comes the big sale, then the second day, and trouble arrives one problem at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'system-design',
  scenarios: [
    oneBusyServer,
    randomLogouts,
    slowOrders,
    samePages,
    hangingPayments,
    noisyClient,
    vanishingOrder,
    cacheStampede,
    hotProduct,
    emailBacklog,
    imageFlood,
    sickServer,
  ],
};
