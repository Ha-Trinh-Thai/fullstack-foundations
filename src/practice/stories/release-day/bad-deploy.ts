import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 5, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: 'api-1 and api-2', x: 9.5, y: 5, w: 5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 5, w: 4.5, h: 2, kind: 'db' };
const registry: FlowNode = { id: 'reg', label: 'image registry', sub: 'old builds kept', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'db' };

export const badDeploy: Scenario = {
  id: 'bad-deploy',
  title: 'Checkout breaks after a release',
  situation:
    'Version 1.5.0 went live at 14:00, and four minutes later about 1 checkout in 3 started failing with an error. The release changed only code: it ran no database migration, changed no settings, and saves orders in the same form as before. The image of version 1.4.0, which ran fine for a week, is still in the registry, and nobody knows yet where the bug is.',
  question: 'Shoppers cannot pay. What do you do first?',
  problem: {
    label: 'After the release of version 1.5.0, about one checkout in three fails on the API servers',
    w: 24,
    h: 10,
    nodes: [shoppers, api, db, registry],
    hops: [
      { at: 'api', note: 'At 14:00 both servers are updated to version 1.5.0.', tag: { api: 'v1.5.0' } },
      { from: 'shop', to: 'api', label: 'POST /orders', note: 'About one order a second arrives, as usual.' },
      { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'Most orders are still saved, and the database is healthy.' },
      { from: 'api', to: 'shop', label: '500 error', kind: 'error', note: 'About 1 checkout in 3 fails, roughly 20 every minute.', set: { api: 'hot' }, tag: { api: '33% fail' } },
    ],
  },
  options: [
    {
      id: 'fix-forward',
      text: 'Find the bug now and release a fix',
      correct: false,
      why: 'Releasing a fix is right when going back is unsafe, or when the fix is one obvious line you are sure of. Here the cause is unknown and going back is safe, so every minute of searching costs about 20 more failed checkouts. A patch written in a hurry can also add a second bug.',
      flow: {
        label: 'The team searches for the bug while checkouts keep failing',
        w: 24,
        h: 10,
        nodes: [shoppers, { ...api, tone: 'hot' }, db, registry],
        hops: [
          { at: 'api', note: 'You start reading logs and the changes in the release. This takes time.', tag: { api: 'searching' } },
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'Shoppers keep trying to pay.' },
          { from: 'api', to: 'shop', label: '500 error', kind: 'error', note: 'Version 1.5.0 is still live, so the failures go on.' },
          { at: 'api', note: 'After 40 minutes about 800 checkouts have failed, and the fix is not yet tested.', tag: { api: '800 failed' } },
        ],
      },
    },
    {
      id: 'roll-back',
      text: 'Roll back to version 1.4.0',
      correct: true,
      why: 'The release ran no migration and changed no settings, so the old code fits the database exactly as it did this morning. Deploying the stored image takes a few minutes and needs no new code. The bug is still in version 1.5.0, so you find and fix it afterwards, without shoppers waiting.',
      flow: {
        label: 'The stored version 1.4.0 image is deployed one server at a time and checkouts work again',
        w: 24,
        h: 10,
        nodes: [shoppers, { ...api, tone: 'hot' }, db, registry],
        hops: [
          { from: 'reg', to: 'api', label: 'image of v1.4.0', kind: 'data', note: 'The exact build that ran before is deployed, one server at a time.', tag: { api: 'v1.4.0' } },
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'You check a real checkout path, not only that the deploy finished.' },
          { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'The old code finds the same tables it has always used.' },
          { from: 'api', to: 'shop', label: '201 created', kind: 'response', note: 'Checkouts succeed again. Those that failed earlier are not repaired by this.', set: { api: 'good' }, tag: { api: 'errors gone' } },
        ],
      },
    },
    {
      id: 'restart',
      text: 'Restart both API servers',
      correct: false,
      why: 'A restart helps when a running process has got into a bad state, such as a memory leak that built up over days. These errors began with new code, and a restart loads that same code again. Restarting both at once also drops the orders that are working.',
      flow: {
        label: 'The servers restart with the same version 1.5.0 code and the errors come back',
        w: 24,
        h: 10,
        nodes: [shoppers, { ...api, tone: 'hot' }, db, registry],
        hops: [
          { at: 'api', note: 'Both servers stop and start again. For a few seconds nothing is answered.', set: { api: 'down' }, tag: { api: 'restarting' } },
          { at: 'api', note: 'They come back running version 1.5.0, with the same bug.', set: { api: 'hot' }, tag: { api: 'v1.5.0 again' } },
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'Shoppers try again.' },
          { from: 'api', to: 'shop', label: '500 error', kind: 'error', note: 'About 1 in 3 still fail.' },
        ],
      },
    },
  ],
  explainSimply:
    'You try a new version of a recipe and the dinner guests start sending plates back. You do not rewrite the recipe while they wait. You go back to the old one, which you know works, and study the new one later.',
  costs:
    'You must keep old builds, and keep releases safe to undo. Everything else in version 1.5.0 is gone until you release again, and a release that had changed the database could not be undone this easily.',
  lesson: { track: 'devops', slug: 'ops-rollbacks-migrations' },
  bottleneck: 'api',
};
