import type { Story } from '../types';
import { badDeploy } from './release-day/bad-deploy';
import { breakingMigration } from './release-day/breaking-migration';
import { failedRestore } from './release-day/failed-restore';
import { ignoredAlerts } from './release-day/ignored-alerts';
import { leakedSecret } from './release-day/leaked-secret';
import { worksOnMyMachine } from './release-day/works-on-my-machine';
import { cutOffPayments } from './release-day/cut-off-payments';
import { tooEarlyTraffic } from './release-day/too-early-traffic';
import { oneBadFeature } from './release-day/one-bad-feature';
import { everyoneAtOnce } from './release-day/everyone-at-once';
import { handMadeChange } from './release-day/hand-made-change';
import { fullDisk } from './release-day/full-disk';

export const releaseDay: Story = {
  id: 'release-day',
  title: 'Release Day',
  topic: 'DevOps',
  summary: 'You ship changes to your online shop. Twelve things go wrong around releases, and you decide what to do.',
  intro:
    'You release changes to a small online shop: a web app, an Express API on two servers and a Postgres database. Twelve times, something goes wrong while you ship or run it. Look at the evidence, pick an answer and watch what it does. All figures here are invented for the story.',
  color: 'devops',
  scenarios: [
    badDeploy,
    breakingMigration,
    leakedSecret,
    worksOnMyMachine,
    ignoredAlerts,
    failedRestore,
    cutOffPayments,
    tooEarlyTraffic,
    oneBadFeature,
    everyoneAtOnce,
    handMadeChange,
    fullDisk,
  ],
};
