import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const deploy: FlowNode = { id: 'dep', label: 'deploy job', x: 0.3, y: 4, w: 4.4, h: 2, kind: 'worker' };
const api1: FlowNode = { id: 'api1', label: 'api-1', sub: 'updated first', x: 9.5, y: 0.5, w: 5, h: 2, kind: 'server' };
const api2: FlowNode = { id: 'api2', label: 'api-2', sub: 'updated second', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'order_items table', x: 18.5, y: 4, w: 5, h: 2, kind: 'db' };

export const breakingMigration: Scenario = {
  id: 'breaking-migration',
  title: 'A renamed column, two versions',
  situation:
    'A release renamed the column `price_cents` to `unit_price_cents` and then updated the two API servers one at a time. Until a server got the new code, every order it handled failed with "column price_cents does not exist", and api-2 waited longest. The team undid the change and wants to try again next week.',
  question: 'How should they rename the column so that no order fails?',
  problem: {
    label: 'The column is renamed while api-2 still runs the old code, so its orders fail',
    w: 24,
    h: 10,
    nodes: [deploy, api1, api2, db],
    hops: [
      { from: 'dep', to: 'db', label: 'RENAME COLUMN', kind: 'data', note: 'The migration renames the column in one step. Both servers still run the old code, so orders start to fail.', set: { api1: 'hot', api2: 'hot' }, tag: { db: 'new name only', api1: 'orders fail', api2: 'orders fail' } },
      { from: 'dep', to: 'api1', label: 'new code', kind: 'event', note: 'api-1 gets the new code first. Now it uses the new name and works.', set: { api1: 'good' }, tag: { api1: 'new code' } },
      { from: 'api2', to: 'db', label: 'INSERT price_cents', kind: 'data', note: 'api-2 has not been updated yet. It still asks for the old name.', tag: { api2: 'old code' } },
      { from: 'db', to: 'api2', label: 'no such column', kind: 'error', note: 'Every order that lands on api-2 fails, although the rename itself took a moment.', set: { api2: 'down' }, tag: { api2: 'orders fail' } },
    ],
  },
  options: [
    {
      id: 'expand-contract',
      text: 'Add the new column, move the code over in steps, drop the old one later',
      correct: true,
      why: 'At each step, the database has what every running version needs, including the one you might roll back to. The first release writes both columns and reads the old one, then you copy the old rows across, then you switch reads. The old column is dropped releases later, once no version uses it.',
      flow: {
        label: 'A new column is added beside the old one, so old and new code both work until the old column is dropped',
        w: 24,
        h: 10,
        nodes: [deploy, api1, api2, db],
        hops: [
          { from: 'dep', to: 'db', label: 'ADD COLUMN', kind: 'data', note: 'The new column is added and may be empty. The old one stays.', tag: { db: 'both columns' } },
          { from: 'dep', to: 'api1', label: 'writes both', kind: 'event', note: 'api-1 now writes both columns and still reads the old one.', tag: { api1: 'writes both' } },
          { from: 'api2', to: 'db', label: 'INSERT price_cents', kind: 'data', note: 'api-2 is still old, and its column is still there.', set: { api2: 'good' }, tag: { api2: 'still works' } },
          { from: 'dep', to: 'api2', label: 'writes both', kind: 'event', note: 'api-2 is updated too. Either version can run, so going back is safe.', set: { api1: 'good' }, tag: { api2: 'writes both' } },
          { at: 'db', note: 'A script copies old rows in small batches. Only then does a later release read the new column, and it still writes both.', tag: { db: 'rows copied' } },
          { from: 'dep', to: 'db', label: 'DROP, much later', kind: 'data', note: 'After further releases stop writing the old column, and none that need it can return, it is dropped.', set: { db: 'good' }, tag: { db: 'new name only', api1: 'new name', api2: 'new name' } },
        ],
      },
    },
    {
      id: 'deploy-faster',
      text: 'Keep the rename and update both servers at once, as fast as possible',
      correct: false,
      why: 'A faster rollout does shorten the time two versions run side by side, which limits the damage of many mistakes. But the old code breaks the moment the column is renamed, and it keeps running until the new code has started. Restarting both together adds a gap with no server at all, and rolling back would fail again.',
      flow: {
        label: 'Both servers are updated together, but orders still fail between the rename and the new code starting',
        w: 24,
        h: 10,
        nodes: [deploy, api1, api2, db],
        hops: [
          { from: 'dep', to: 'db', label: 'RENAME COLUMN', kind: 'data', note: 'The old name is gone at once.', tag: { db: 'new name only' } },
          { from: 'api2', to: 'db', label: 'INSERT price_cents', kind: 'data', note: 'The old code is still running on both servers and still takes orders.' },
          { from: 'db', to: ['api1', 'api2'], label: 'no such column', kind: 'error', note: 'Both servers still run the old code, so orders fail on both.', set: { api1: 'hot', api2: 'hot' }, tag: { api1: 'orders fail', api2: 'orders fail' } },
          { from: 'dep', to: ['api1', 'api2'], label: 'restart both', kind: 'event', note: 'While both restart, no server answers. Shorter is still not zero.', set: { api1: 'down', api2: 'down' }, tag: { api1: 'restarting', api2: 'restarting' } },
        ],
      },
    },
    {
      id: 'code-first',
      text: 'Deploy the new code first, then run the rename',
      correct: false,
      why: 'Code before schema is the right order when the new code stops using something, such as before dropping a column. Here the new code asks for `unit_price_cents`, which does not exist until the rename runs. Each server fails as soon as it is updated.',
      flow: {
        label: 'New code is deployed before the rename and asks for a column that does not exist yet',
        w: 24,
        h: 10,
        nodes: [deploy, api1, api2, db],
        hops: [
          { from: 'dep', to: 'api1', label: 'new code', kind: 'event', note: 'api-1 gets code that uses the new name.', tag: { api1: 'new code' } },
          { from: 'api1', to: 'db', label: 'INSERT new name', kind: 'data', note: 'The column is still called `price_cents`.' },
          { from: 'db', to: 'api1', label: 'no such column', kind: 'error', note: 'Orders on api-1 fail.', set: { api1: 'down' }, tag: { api1: 'orders fail' } },
          { from: 'dep', to: 'api2', label: 'new code', kind: 'event', note: 'The rollout goes on to api-2, unless something stops it.', tag: { api2: 'new code' } },
          { from: 'api2', to: 'db', label: 'INSERT new name', kind: 'data', note: 'api-2 asks for the same missing column.' },
          { from: 'db', to: 'api2', label: 'no such column', kind: 'error', note: 'Now every order fails, before the rename has even started.', set: { api2: 'down' }, tag: { api2: 'orders fail' } },
        ],
      },
    },
  ],
  explainSimply:
    'A shop changes its phone number. If the old line is cut the same day, people with old leaflets cannot get through. So you run both numbers for a while, hand out new leaflets, and only then close the old line.',
  costs:
    'One rename becomes several releases and migrations over days or weeks. The code must write two columns for a while, the old rows must be copied, and the old column must be made optional before any release stops writing it.',
  lesson: { track: 'backend', slug: 'migrations' },
  bottleneck: 'api2',
};
