import type { Story } from '../types';
import { allOrNothing } from './tricky-script/all-or-nothing';
import { cardOpens } from './tricky-script/card-opens';
import { changedOriginal } from './tricky-script/changed-original';
import { emptyNote } from './tricky-script/empty-note';
import { frozenSpinner } from './tricky-script/frozen-spinner';
import { lateDiscount } from './tricky-script/late-discount';
import { lostCart } from './tricky-script/lost-cart';
import { oneByOne } from './tricky-script/one-by-one';
import { pennyOff } from './tricky-script/penny-off';
import { sameReminder } from './tricky-script/same-reminder';
import { strangeSizes } from './tricky-script/strange-sizes';
import { zeroIsEmpty } from './tricky-script/zero-is-empty';

export const trickyScript: Story = {
  id: 'tricky-script',
  title: 'The Tricky Script',
  topic: 'JavaScript traps',
  summary: 'Small scripts on your shop’s pages do surprising things. Read the code and pick the fix.',
  intro:
    'Your online shop is a web app, an Express API and a Postgres database. Here the trouble is in small pieces of JavaScript on its pages: they look right and behave oddly. Read the lines, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'typescript',
  scenarios: [
    sameReminder,
    lostCart,
    lateDiscount,
    changedOriginal,
    zeroIsEmpty,
    allOrNothing,
    strangeSizes,
    oneByOne,
    pennyOff,
    emptyNote,
    cardOpens,
    frozenSpinner,
  ],
};
