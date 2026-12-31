import type { Story } from '../types';
import { combinedRules } from './green-build/combined-rules';
import { fineForOne } from './green-build/fine-for-one';
import { flakyTest } from './green-build/flaky-test';
import { freeShipping } from './green-build/free-shipping';
import { friendlyFake } from './green-build/friendly-fake';
import { fullCoverage } from './green-build/full-coverage';
import { ignoredRed } from './green-build/ignored-red';
import { invisibleButton } from './green-build/invisible-button';
import { newYearTest } from './green-build/new-year-test';
import { outdatedFake } from './green-build/outdated-fake';
import { sharedCustomer } from './green-build/shared-customer';
import { slowSuite } from './green-build/slow-suite';

export const greenBuild: Story = {
  id: 'green-build',
  title: 'The Green Build',
  topic: 'Testing',
  summary: 'Your shop’s team trusts its tests. The build is green, and things still go wrong.',
  intro:
    'You work on a small online shop: a web app, an Express API and a Postgres database. Every change is tested by an automatic build, and the team ships when it turns green. Twelve times, that trust lets you down. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'testing',
  scenarios: [
    outdatedFake,
    flakyTest,
    fullCoverage,
    freeShipping,
    sharedCustomer,
    slowSuite,
    friendlyFake,
    combinedRules,
    ignoredRed,
    fineForOne,
    invisibleButton,
    newYearTest,
  ],
};
