import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'live data', x: 0.3, y: 3.5, w: 4.4, h: 2, kind: 'db' };
const store: FlowNode = { id: 'store', label: 'backup store', sub: 'nightly files', x: 9.5, y: 3.5, w: 5, h: 2, kind: 'external' };
const team: FlowNode = { id: 'team', label: 'the team', x: 19, y: 3.5, w: 4.5, h: 2, kind: 'client' };
const check: FlowNode = { id: 'job', label: 'restore test', sub: 'scheduled job', x: 9.5, y: 8, w: 5, h: 2, kind: 'worker' };
const replica: FlowNode = { id: 'rep', label: 'replica', sub: 'second database', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'db' };

export const failedRestore: Scenario = {
  id: 'failed-restore',
  title: 'The backup that was never a backup',
  situation:
    'Sam tried to copy last night’s backup into a test database, and the restore failed because the file is cut off. The nightly job has reported "success" for months, because it only checks that the upload finished. The live database is fine, and this was the first time anyone had tried a restore.',
  question: 'What stops this from going unnoticed next time?',
  problem: {
    label: 'The nightly job stores a cut-off file, reports success, and the fault appears only at restore time',
    w: 24,
    h: 10.5,
    nodes: [db, store, team],
    hops: [
      { from: 'db', to: 'store', label: 'nightly dump', kind: 'data', note: 'The dump stops part way, and the part that exists is uploaded.', set: { store: 'hot' }, tag: { store: 'cut off' } },
      { from: 'store', to: 'team', label: '"success"', kind: 'response', note: 'The upload finished, so the job reports success.', tag: { team: 'feels safe' } },
      { from: 'team', to: 'store', label: 'restore', note: 'Only much later does someone try to use a backup.' },
      { from: 'store', to: 'team', label: 'cannot read', kind: 'error', note: 'Only now does anyone learn the file is useless.', set: { team: 'hot' } },
    ],
  },
  options: [
    {
      id: 'hourly',
      text: 'Run the backup every hour instead of every night',
      correct: false,
      why: 'More frequent backups lose less data when they can be restored, so it is worth weighing once they work. Here the same job would write the same broken file 24 times a day, and still report success.',
      flow: {
        label: 'Hourly backups produce more cut-off files that nobody checks',
        w: 24,
        h: 10.5,
        nodes: [db, { ...store, tone: 'hot' }, team],
        hops: [
          { from: 'db', to: 'store', label: 'hourly dump', kind: 'data', note: 'The same job now runs 24 times a day.', tag: { store: '24 a day' } },
          { at: 'store', note: 'Each file is cut off in the same way.', tag: { store: 'all cut off' } },
          { from: 'store', to: 'team', label: '"success"', kind: 'response', note: 'The reports still say all is well.' },
        ],
      },
    },
    {
      id: 'auto-restore',
      text: 'Restore a backup automatically on a schedule and check the data',
      correct: true,
      why: 'A real restore into a throwaway database, followed by checks such as the row count and the newest order, proves the file is usable. It raises an alert the first time a test fails. It finds the fault but does not repair it: you still have to find out why the dump stops, and make the job fail whenever it does.',
      flow: {
        label: 'A scheduled restore test fails on the broken file, the team fixes the job, and the next test passes',
        w: 24,
        h: 10.5,
        nodes: [db, { ...store, tone: 'hot' }, team, check],
        hops: [
          { from: 'job', to: 'store', label: 'fetch latest', note: 'The job takes the newest file, as a real recovery would.' },
          { from: 'store', to: 'job', label: 'restore fails', kind: 'error', note: 'It loads into a scratch database, never into the live one.', tag: { job: 'failed' } },
          { from: 'job', to: 'team', label: 'alert', kind: 'event', note: 'The team hears after the next test, not months later.' },
          { at: 'team', note: 'They find out why the dump stops and fix it. They also make a half-finished dump count as a failure.', tag: { team: 'job fixed' } },
          { from: 'db', to: 'store', label: 'full dump', kind: 'data', note: 'The next backup is complete.' },
          { from: 'store', to: 'job', label: 'restores, counted', kind: 'response', note: 'Rows and the newest order look right. The test runs again on every schedule.', set: { store: 'good', job: 'good' }, tag: { store: 'proven', job: 'passed' } },
        ],
      },
    },
    {
      id: 'replica',
      text: 'Add a replica, so there is always a second live copy of the data',
      correct: false,
      why: 'A replica is a good answer to a database machine dying. It copies every change, including a wrong `DELETE`, so it is not a backup. It also does nothing to the broken backup files.',
      flow: {
        label: 'A replica copies a mistaken delete, and the backup files are still unreadable',
        w: 24,
        h: 10.5,
        nodes: [db, { ...store, tone: 'hot' }, team, replica],
        hops: [
          { from: 'db', to: 'rep', label: 'every change', kind: 'data', note: 'The replica follows the live database within moments.' },
          { from: 'db', to: 'store', label: 'nightly dump', kind: 'data', note: 'The backup job is unchanged and still writes cut-off files.', tag: { store: 'cut off' } },
          { at: 'db', note: 'One day someone deletes orders by mistake.', set: { db: 'hot' }, tag: { db: 'rows deleted' } },
          { from: 'db', to: 'rep', label: 'delete too', kind: 'error', note: 'The replica deletes the same rows.', set: { rep: 'hot' }, tag: { rep: 'rows gone' } },
          { from: 'team', to: 'store', label: 'restore', note: 'The backup is the last hope, and it cannot be read.' },
        ],
      },
    },
  ],
  explainSimply:
    'A spare tyre in the car is only useful if it holds air. Instead of trusting that it is there, you take it out and check it regularly, before you have a flat.',
  costs:
    'The test needs a spare database server, time and someone who reacts when it fails. It only checks what you ask it to check, and only as often as it runs.',
  lesson: { track: 'devops', slug: 'ops-backups-dr' },
  bottleneck: 'store',
};
