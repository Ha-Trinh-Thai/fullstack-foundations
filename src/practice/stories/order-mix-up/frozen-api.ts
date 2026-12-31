import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'shop staff', x: 0.3, y: 1, w: 3.5, kind: 'client' };
const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 6.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', sub: 'one Node process', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 3.5, kind: 'db' };

export const frozenApi: Scenario = {
  id: 'frozen-api',
  title: 'One report stops the whole shop',
  situation:
    'When staff open the yearly sales report, every request to that server hangs for up to 8 seconds, even the health check. The rows arrive from Postgres quickly. Then the handler adds them up in a long JavaScript loop, with one CPU core at 100%.',
  question: 'How do you keep the shop answering while the report is built?',
  problem: {
    label: 'A long calculation holds the only JavaScript thread, so shoppers wait until the report is done',
    w: 24,
    h: 10,
    nodes: [staff, shoppers, api, db],
    hops: [
      { from: 'staff', to: 'api', label: 'GET /report', note: 'Someone asks for the yearly report.' },
      { from: 'api', to: 'db', label: 'SELECT sales', kind: 'data', note: 'While the database works, the server is free.' },
      { from: 'db', to: 'api', label: 'many rows', kind: 'response', note: 'The rows come back quickly.' },
      { at: 'api', note: 'The loop that adds them up runs for 8 seconds without a pause.', set: { api: 'hot' }, tag: { api: 'busy 8 s' } },
      { from: 'shop', to: 'api', label: 'GET /products', note: 'This request has to wait: all JavaScript runs on one thread.' },
      { from: 'api', to: 'shop', label: 'no reply yet', kind: 'error', note: 'Nothing else is answered until the loop ends.' },
    ],
  },
  options: [
    {
      id: 'worker-thread',
      text: 'Run the adding up in a worker thread',
      correct: true,
      why: 'A worker thread has its own JavaScript thread, so the main one keeps answering while the handler awaits the result. Let the worker load the rows over its own database connection, since handing over a big list costs time too. The report still takes about 8 seconds and needs a CPU core to run on.',
      flow: {
        label: 'A worker thread does the calculation, so the main thread keeps serving shoppers',
        w: 24,
        h: 10,
        nodes: [staff, shoppers, { ...api, tone: 'hot' }, db, { id: 'worker', label: 'worker thread', sub: 'same process', x: 19, y: 7.5, kind: 'worker' }],
        hops: [
          { from: 'staff', to: 'api', label: 'GET /report', note: 'Someone asks for the report.' },
          { from: 'api', to: 'worker', label: 'build the report', note: 'The main thread hands the job over and does not wait in place.' },
          { at: 'worker', note: 'The worker loads the rows and adds them up on its own thread.', tag: { worker: 'busy 8 s' } },
          { from: 'shop', to: 'api', label: 'GET /products', note: 'The main thread is free to take this.', set: { api: 'good' }, tag: { api: 'free' } },
          { from: 'api', to: 'shop', label: 'page, fast', kind: 'response', note: 'Shoppers no longer notice the report.' },
          { from: 'worker', to: 'api', label: 'report ready', kind: 'response', note: 'When it finishes, the handler sends the report to the staff.' },
        ],
      },
    },
    {
      id: 'make-async',
      text: 'Make the report function `async`, so others can run in between',
      correct: false,
      why: '`async` lets a function `await` things that happen elsewhere, such as a database reply. It does not move your own code to another thread. A long loop holds the thread inside an `async` function just as before. Even an `await` in the loop does not help unless it really lets waiting requests in, as a pause with `setImmediate` does.',
      flow: {
        label: 'The function is async but its loop still runs on the only JavaScript thread',
        w: 24,
        h: 10,
        nodes: [staff, shoppers, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'api', note: 'The function now says `async` and returns a promise.', tag: { api: 'async' } },
          { from: 'staff', to: 'api', label: 'GET /report', note: 'Someone asks for the report.' },
          { at: 'api', note: 'After the rows arrive, the same loop runs on the same thread.', tag: { api: 'busy 8 s' } },
          { from: 'shop', to: 'api', label: 'GET /products', note: 'A shopper arrives during the loop.' },
          { from: 'api', to: 'shop', label: 'no reply yet', kind: 'error', note: 'Still frozen.' },
        ],
      },
    },
    {
      id: 'longer-timeout',
      text: 'Give the report a longer timeout',
      correct: false,
      why: 'A longer timeout helps if the report itself is being cut off before it finishes. It changes nothing about how long the thread is held, so shoppers still wait up to 8 seconds.',
      flow: {
        label: 'The report is allowed more time, and shoppers still wait while it runs',
        w: 24,
        h: 10,
        nodes: [staff, shoppers, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'staff', note: 'The staff page now waits up to 60 seconds for the report.', tag: { staff: 'waits 60 s' } },
          { from: 'staff', to: 'api', label: 'GET /report', note: 'Someone asks for the report.' },
          { at: 'api', note: 'The loop runs for 8 seconds, as before.', tag: { api: 'busy 8 s' } },
          { from: 'shop', to: 'api', label: 'GET /products', note: 'Shoppers still join the queue.' },
          { from: 'api', to: 'shop', label: 'no reply yet', kind: 'error', note: 'Only the report became more patient.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shop has one person at the till. If they stop to count the whole year’s receipts, the queue waits, even if they promise to do it politely. Give the receipts to a colleague in the back room.',
  costs:
    'Worker code is more to write and test, and you should limit how many reports run at once. If SQL can do the totals, or the report can be made later by a background job, those may be simpler.',
  lesson: { track: 'backend', slug: 'node-event-loop' },
  bottleneck: 'api',
};
