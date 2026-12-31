import type { Story } from '../types';
import { bestDay } from './slow-answer/best-day';
import { fullMemory } from './slow-answer/full-memory';
import { logSearch } from './slow-answer/log-search';
import { packingWays } from './slow-answer/packing-ways';
import { priceMatch } from './slow-answer/price-match';
import { topTen } from './slow-answer/top-ten';

export const slowAnswer: Story = {
  id: 'slow-answer',
  title: 'The Slow Answer',
  topic: 'Algorithms',
  summary: 'The shop’s code gives the right answers, far too slowly or far too greedily. Six jobs need a better way.',
  intro:
    'You look after the code behind a small online shop: its pages, its API and its night jobs. Nothing here is wrong in what it answers, only in what it costs to get there. Reckon on about 100 million simple steps a second, and note that all figures are invented for the story.',
  color: 'generic-cs',
  scenarios: [priceMatch, logSearch, topTen, fullMemory, bestDay, packingWays],
};
