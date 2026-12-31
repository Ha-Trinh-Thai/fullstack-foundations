import type { Story } from '../types';
import { flakyTest } from './green-build/flaky-test';
import { freeShipping } from './green-build/free-shipping';
import { fullCoverage } from './green-build/full-coverage';
import { outdatedFake } from './green-build/outdated-fake';
import { sharedCustomer } from './green-build/shared-customer';
import { slowSuite } from './green-build/slow-suite';

export const greenBuild: Story = {
  id: 'green-build',
  title: 'The Green Build',
  topic: 'Testing',
  summary: 'Your shop’s team trusts its tests. The build is green, and things still go wrong.',
  intro:
    'You work on a small online shop: a web app, an Express API and a Postgres database. Every change is tested by an automatic build, and the team ships when it turns green. Six times, that trust lets you down. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'testing',
  scenarios: [outdatedFake, flakyTest, fullCoverage, freeShipping, sharedCustomer, slowSuite],
};
