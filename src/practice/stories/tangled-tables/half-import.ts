import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const job: FlowNode = { id: 'job', label: 'price script', x: 0.3, y: 3.5, w: 4, kind: 'worker' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'products', x: 19, y: 3.5, kind: 'db' };

export const halfImport: Scenario = {
  id: 'half-import',
  title: 'Some prices rose, some did not',
  situation:
    'A script raises 5,000 prices by 5%, sending one `UPDATE` per product, and a full run takes 40 seconds. Last night its network connection dropped for ten minutes after about 3,100 updates, each already saved, and with no log nobody could say which prices were new. Staff have now put the old prices back and will run it again.',
  question: 'How do you run it so that a break does not leave the price list mixed?',
  problem: {
    label: 'Each update is saved on its own, so a dropped connection leaves only part of the prices raised',
    w: 24,
    h: 10,
    nodes: [job, db],
    hops: [
      { from: 'job', to: 'db', label: 'UPDATE 1', kind: 'data', note: 'Each statement is saved the moment it finishes.' },
      { from: 'job', to: 'db', label: 'UPDATE 3,100', kind: 'data', note: 'Shoppers already see the new prices one by one.', tag: { db: '3,100 new' } },
      { from: 'job', to: 'db', label: 'line drops', kind: 'error', note: 'The other 1,900 updates never arrive.', set: { db: 'hot' }, tag: { db: '1,900 old' } },
      { at: 'job', note: 'The script stops with an error. It has no record of which rows were saved.', tag: { job: 'stopped' } },
    ],
  },
  options: [
    {
      id: 'from-top',
      text: 'Start again from the top whenever it stops',
      correct: false,
      why: 'Restarting is safe for a job that writes the same final value however often it runs. This one multiplies the current price. The first 3,100 products would be raised twice, so 20.00 becomes 22.05 instead of 21.00.',
      flow: {
        label: 'The second run raises the already raised prices again',
        w: 24,
        h: 10,
        nodes: [job, { ...db, tone: 'hot' }],
        hops: [
          { from: 'job', to: 'db', label: '3,100 updates', kind: 'data', note: 'The run stops part way, as before.', tag: { db: '3,100 new' } },
          { from: 'job', to: 'db', label: 'from row 1', kind: 'data', note: 'The restart multiplies every price by 1.05 again.' },
          { at: 'db', note: 'The early products went up twice.', tag: { db: '3,100 twice' } },
          { at: 'job', note: 'The run reports success, so the error may go unnoticed.', tag: { job: '“done”' } },
        ],
      },
    },
    {
      id: 'one-transaction',
      text: 'Run all 5,000 updates inside one transaction',
      correct: true,
      why: 'Take one client from the pool and send `BEGIN`, every update and `COMMIT` on it. If the connection drops before the commit, Postgres throws all of it away, so you simply run it again. If it drops during `COMMIT` itself, check a few prices first, because you cannot know whether it got through. When every price follows the same rule, one `UPDATE` for all of them is also all or nothing.',
      flow: {
        label: 'A dropped connection before the commit cancels every change, so the old prices all remain',
        w: 24,
        h: 10,
        nodes: [job, { ...db, tone: 'hot' }],
        hops: [
          { from: 'job', to: 'db', label: 'BEGIN', kind: 'data', note: 'Nothing sent after this is visible to shoppers yet.' },
          { from: 'job', to: 'db', label: '3,100 updates', kind: 'data', note: 'The changes are pending, not saved.', tag: { db: 'pending' } },
          { from: 'job', to: 'db', label: 'line drops', kind: 'error', note: 'Once Postgres notices the session is gone, it rolls everything back.' },
          { at: 'db', note: 'All 5,000 products still have the old price.', set: { db: 'good' }, tag: { db: 'all old' } },
          { from: 'job', to: 'db', label: 'run again', kind: 'data', note: 'The next full run commits, and every new price appears at once.', tag: { db: 'all new' } },
        ],
      },
    },
    {
      id: 'retry-each',
      text: 'Retry every failed `UPDATE` up to three times',
      correct: false,
      why: 'A few retries can ride out a blip lasting a second or two. This break lasted ten minutes, so the tries run out. A retry is also risky here: if a price was saved but the reply was lost, it is raised twice.',
      flow: {
        label: 'The retries all fail during the long break, leaving the list mixed',
        w: 24,
        h: 10,
        nodes: [job, { ...db, tone: 'hot' }],
        hops: [
          { from: 'job', to: 'db', label: '3,100 updates', kind: 'data', note: 'These are saved one by one.', tag: { db: '3,100 new' } },
          { from: 'job', to: 'db', label: '3 retries', kind: 'error', note: 'The line is still down for all three tries.' },
          { at: 'job', note: 'The script gives up.', tag: { job: 'stopped' } },
          { at: 'db', note: 'The price list is part old and part new.', tag: { db: 'still mixed' } },
        ],
      },
    },
  ],
  explainSimply:
    'Changing shelf labels one by one leaves a muddle if you are called away. Prepare the new labels behind the counter and swap them all in one go, or leave every old one up.',
  costs:
    'Each updated product stays locked until the commit, so run it at a quiet time, and set `idle_in_transaction_session_timeout` for the script in case Postgres is slow to notice it has gone. A checkout holding several products can deadlock with it, so both should be ready to retry the whole transaction.',
  lesson: { track: 'backend', slug: 'transactions' },
  bottleneck: 'db',
};
