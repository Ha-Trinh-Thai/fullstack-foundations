import type { Story } from '../types';
import { anyTypo } from './type-that-lied/any-typo';
import { forgottenAwait } from './type-that-lied/forgotten-await';
import { newStatus } from './type-that-lied/new-status';
import { silencedMissing } from './type-that-lied/silenced-missing';
import { stringPrice } from './type-that-lied/string-price';
import { swappedIds } from './type-that-lied/swapped-ids';

export const typeThatLied: Story = {
  id: 'type-that-lied',
  title: 'The Type That Lied',
  topic: 'TypeScript',
  summary: 'The code compiles and shoppers still hit bugs. Six times, you find out what the types did not check.',
  intro:
    'You look after a small online shop whose web app and Express API are written in TypeScript. The build is green, and still things go wrong for shoppers. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'typescript',
  scenarios: [anyTypo, stringPrice, newStatus, silencedMissing, swappedIds, forgottenAwait],
};
