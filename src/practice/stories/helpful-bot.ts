import type { Story } from '../types';
import { almostJson } from './helpful-bot/almost-json';
import { forgottenNumber } from './helpful-bot/forgotten-number';
import { halfAnAnswer } from './helpful-bot/half-an-answer';
import { madeUpPolicy } from './helpful-bot/made-up-policy';
import { missingPage } from './helpful-bot/missing-page';
import { quietDrop } from './helpful-bot/quiet-drop';
import { risingBill } from './helpful-bot/rising-bill';
import { sneakyReview } from './helpful-bot/sneaky-review';
import { splitTable } from './helpful-bot/split-table';
import { staffNotes } from './helpful-bot/staff-notes';
import { surpriseRefund } from './helpful-bot/surprise-refund';
import { wrongTool } from './helpful-bot/wrong-tool';

export const helpfulBot: Story = {
  id: 'helpful-bot',
  title: 'The Helpful Bot',
  topic: 'AI',
  summary: 'Your shop’s support assistant is eager to help. Twelve things go wrong, and you decide how to fix them.',
  intro:
    'You look after a small online shop: a web app, an Express API, a Postgres database and a support assistant that answers shoppers from the help pages with a language model. The bot means well, and trouble arrives one problem at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'ai',
  scenarios: [
    madeUpPolicy, missingPage, sneakyReview, risingBill, surpriseRefund, quietDrop,
    staffNotes, almostJson, halfAnAnswer, forgottenNumber, wrongTool, splitTable,
  ],
};
