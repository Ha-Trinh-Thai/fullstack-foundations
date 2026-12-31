import type { Story } from '../types';
import { anyColumn } from './type-that-lied/any-column';
import { anyTypo } from './type-that-lied/any-typo';
import { driftedCopy } from './type-that-lied/drifted-copy';
import { firstOfNone } from './type-that-lied/first-of-none';
import { forgottenAwait } from './type-that-lied/forgotten-await';
import { impossibleOrder } from './type-that-lied/impossible-order';
import { newStatus } from './type-that-lied/new-status';
import { silencedMissing } from './type-that-lied/silenced-missing';
import { stringPrice } from './type-that-lied/string-price';
import { swappedIds } from './type-that-lied/swapped-ids';
import { widenedMethod } from './type-that-lied/widened-method';
import { wrongGuest } from './type-that-lied/wrong-guest';

export const typeThatLied: Story = {
  id: 'type-that-lied',
  title: 'The Type That Lied',
  topic: 'TypeScript',
  summary: 'The code compiles and shoppers still hit bugs. Twelve times, you find out what the types did not check.',
  intro:
    'You look after a small online shop whose web app and Express API are written in TypeScript. The build is green, and still things go wrong in the shop. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'typescript',
  scenarios: [
    anyTypo,
    stringPrice,
    newStatus,
    silencedMissing,
    swappedIds,
    forgottenAwait,
    impossibleOrder,
    firstOfNone,
    widenedMethod,
    driftedCopy,
    anyColumn,
    wrongGuest,
  ],
};
