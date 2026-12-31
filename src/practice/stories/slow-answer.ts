import type { Story } from '../types';
import { anyTwoDates } from './slow-answer/any-two-dates';
import { bestDay } from './slow-answer/best-day';
import { buildOrder } from './slow-answer/build-order';
import { fewestStops } from './slow-answer/fewest-stops';
import { fullMemory } from './slow-answer/full-memory';
import { giftCardPair } from './slow-answer/gift-card-pair';
import { logSearch } from './slow-answer/log-search';
import { mostDeliveries } from './slow-answer/most-deliveries';
import { nextHigherPrice } from './slow-answer/next-higher-price';
import { packingWays } from './slow-answer/packing-ways';
import { priceMatch } from './slow-answer/price-match';
import { topTen } from './slow-answer/top-ten';

export const slowAnswer: Story = {
  id: 'slow-answer',
  title: 'The Slow Answer',
  topic: 'Algorithms',
  summary: 'The shop’s code gives the right answers, far too slowly or far too greedily. Twelve jobs need a better way.',
  intro:
    'You look after the code behind a small online shop: its pages, its API, its night jobs and its deliveries. Nothing here is wrong in what it answers, only in what it costs to get there. Reckon on about 100 million simple steps a second, and note that all figures are invented for the story.',
  color: 'generic-cs',
  scenarios: [priceMatch, logSearch, topTen, fullMemory, bestDay, packingWays, fewestStops, buildOrder, anyTwoDates, giftCardPair, nextHigherPrice, mostDeliveries],
};
