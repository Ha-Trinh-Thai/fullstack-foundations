import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const one: FlowNode = { id: 'one', label: 'server 1', sub: 'midnight timer', x: 0.3, y: 1, w: 4, kind: 'worker' };
const two: FlowNode = { id: 'two', label: 'server 2', sub: 'midnight timer', x: 0.3, y: 6.5, w: 4, kind: 'worker' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 9.5, y: 8, kind: 'db' };
const mail: FlowNode = { id: 'mail', label: 'customers', sub: 'inboxes', x: 19, y: 3.5, kind: 'external' };

export const twoMidnights: Scenario = {
  id: 'two-midnights',
  title: 'Two emails at midnight',
  situation:
    'Every customer with a voucher due now gets the same email twice. You added a second server last week, and both have a timer that starts the voucher job in the same second at midnight. The job takes 5 minutes and does not look for earlier runs.',
  question: 'How do you make the job run once a night, with either server able to do it?',
  problem: {
    label: 'Both servers start the voucher job at midnight, so every customer is emailed twice',
    w: 24,
    h: 10.5,
    nodes: [one, two, db, mail],
    hops: [
      { from: 'one', to: 'db', label: 'who has a voucher?', kind: 'data', note: 'Server 1’s timer fires at 00:00:00.' },
      { from: 'two', to: 'db', label: 'who has a voucher?', kind: 'data', note: 'Server 2’s timer fires in the same second.' },
      { from: 'one', to: 'mail', label: 'voucher email', note: 'Server 1 sends the whole list.' },
      { from: 'two', to: 'mail', label: 'voucher email', note: 'Server 2 sends it too, knowing nothing of the other.', set: { mail: 'hot' }, tag: { mail: '2 each' } },
    ],
  },
  options: [
    {
      id: 'check-first',
      text: 'Have the job check first whether it already ran tonight',
      correct: false,
      why: 'A check does stop a second run that starts after the first has been recorded. Here both look in the same second, before either has recorded anything, so both see "not yet". Looking and then writing are two separate steps.',
      flow: {
        label: 'Both servers check at once, both find no earlier run and both send',
        w: 24,
        h: 10.5,
        nodes: [one, two, db, { ...mail, tone: 'hot' }],
        hops: [
          { from: 'one', to: 'db', label: 'ran tonight?', kind: 'data', note: 'Server 1 looks before it starts.' },
          { from: 'two', to: 'db', label: 'ran tonight?', kind: 'data', note: 'Server 2 looks in the same instant.' },
          { at: 'db', note: 'Nothing is recorded yet, so both hear "no".', tag: { db: 'no, no' } },
          { from: 'one', to: 'mail', label: 'voucher email', note: 'Server 1 goes ahead.' },
          { from: 'two', to: 'mail', label: 'voucher email', note: 'So does server 2.', tag: { mail: 'still 2' } },
        ],
      },
    },
    {
      id: 'unique-run',
      text: 'Have both add tonight’s job under a key that must be unique',
      correct: true,
      why: 'Each timer inserts a job with a key such as `vouchers:2026-12-31` in a `UNIQUE` column, using `ON CONFLICT DO NOTHING`. The database lets one insert win, and a worker on either server takes that job. A worker that dies half way makes it run again, so each email still needs its own guard against repeats.',
      flow: {
        label: 'Both timers try to add the job, only one row is made, and one server sends the emails',
        w: 24,
        h: 10.5,
        nodes: [one, two, db, { ...mail, tone: 'hot' }],
        hops: [
          { from: 'one', to: 'db', label: 'add tonight’s job', kind: 'data', note: 'Server 1 inserts the job for this date.', tag: { db: '1 job' } },
          { from: 'two', to: 'db', label: 'add tonight’s job', kind: 'data', note: 'Server 2 uses the same key, so no second row is made.' },
          { from: 'db', to: 'two', label: 'claim the job', kind: 'data', note: 'Workers take jobs from the table. This time server 2 gets it, though server 1 added it.' },
          { from: 'two', to: 'mail', label: 'voucher email', note: 'The list is sent once.', set: { mail: 'good' }, tag: { mail: '1 each' } },
        ],
      },
    },
    {
      id: 'hour-apart',
      text: 'Start the second server’s timer an hour after the first',
      correct: false,
      why: 'Spreading jobs out helps when they compete for CPU or database time. This job does not look for earlier runs, so server 2 simply sends the same emails at 01:00.',
      flow: {
        label: 'The second run happens an hour later and sends the same emails again',
        w: 24,
        h: 10.5,
        nodes: [one, two, db, { ...mail, tone: 'hot' }],
        hops: [
          { from: 'one', to: 'mail', label: 'voucher email', note: 'At 00:00 server 1 sends the list.' },
          { at: 'two', note: 'An hour passes, and server 2’s timer fires.', tag: { two: '01:00' } },
          { from: 'two', to: 'db', label: 'who has a voucher?', kind: 'data', note: 'The same customers are still due.' },
          { from: 'two', to: 'mail', label: 'voucher email', note: 'They get the second copy, only later.', tag: { mail: 'still 2' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two flatmates both remember the rent is due. If there is one envelope marked "December", only the one who picks it up can pay, and the other finds it gone.',
  costs:
    'If you do not have a jobs table and a worker yet, you need both, and someone must notice if a night’s job fails.',
  lesson: { track: 'backend', slug: 'background-jobs' },
  bottleneck: 'mail',
};
