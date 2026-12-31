import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'tests', x: 0.5, y: 1, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'checkout API', x: 9.5, y: 1, w: 5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'database', sub: '10 connections', x: 18.5, y: 1, w: 5, kind: 'db' };
const buyers: FlowNode = { id: 'buyers', label: '300 shoppers', x: 9.5, y: 7.5, w: 5, kind: 'client' };

export const fineForOne: Scenario = {
  id: 'fine-for-one',
  title: 'Sale night at the till',
  situation:
    'Every test passes, and each sends one request at a time: a checkout answers in 250 ms. In the last sale 300 shoppers pressed Pay at once, and many gave up after waiting 5 seconds. The next sale should be about as big.',
  question: 'The team will tune checkout. How do they learn before the next sale whether it will cope?',
  problem: {
    label: 'One test request is quick, but three hundred shoppers queue for ten database connections and some give up',
    w: 24,
    h: 10.5,
    nodes: [tests, shop, db, buyers],
    hops: [
      { from: 'tests', to: 'shop', label: 'one checkout', note: 'It borrows a connection at once.' },
      { from: 'shop', to: 'tests', label: '250 ms', kind: 'response', note: 'Fast and correct, so the test passes.', set: { tests: 'good' } },
      { from: 'buyers', to: 'shop', label: '300 at once', note: 'On sale night they all arrive together.' },
      { from: 'shop', to: 'db', label: 'wait in turn', kind: 'data', note: 'Each checkout holds a connection for 200 ms, and only 10 exist.', set: { db: 'hot' }, tag: { db: '30 rounds' } },
      { from: 'shop', to: 'buyers', label: 'up to 6 s', kind: 'error', note: 'The last ones wait longer than 5 seconds and give up.', set: { shop: 'down' }, tag: { shop: 'timeouts' } },
    ],
  },
  options: [
    {
      id: 'more-journeys',
      text: 'Add browser tests for each way of paying',
      correct: false,
      why: 'More journeys can find broken buttons or a payment method that fails. Each still plays a single shopper, who never has to queue, so the slowdown does not appear.',
      flow: {
        label: 'More single shopper browser tests pass and the sale night queue returns',
        w: 24,
        h: 10.5,
        nodes: [tests, shop, db, buyers],
        hops: [
          { from: 'tests', to: 'shop', label: 'card, then wallet', note: 'Each way of paying is tried in turn.' },
          { from: 'shop', to: 'tests', label: 'all pass', kind: 'response', note: 'One at a time, a connection is always free.' },
          { from: 'buyers', to: 'shop', label: '300 at once', note: 'The next sale starts.' },
          { from: 'shop', to: 'db', label: 'long queue', kind: 'data', note: 'The same 10 connections are fought over.', set: { db: 'hot' } },
          { from: 'shop', to: 'buyers', label: 'gave up', kind: 'error', note: 'No test had a queue in it.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'time-one',
      text: 'Time one checkout and fail if it is too slow',
      correct: false,
      why: 'A time limit on one request catches code that gets slow for everyone, such as a heavy new query. Today one checkout takes 250 ms, which any sensible limit accepts. The trouble is waiting behind others.',
      flow: {
        label: 'A time limit on one checkout passes although a crowd would still wait',
        w: 24,
        h: 10.5,
        nodes: [tests, shop, db, buyers],
        hops: [
          { from: 'tests', to: 'shop', label: 'one checkout', note: 'The test now has a stopwatch and a 1 second limit.' },
          { from: 'shop', to: 'tests', label: '250 ms: pass', kind: 'response', note: 'Well inside the limit.', tag: { tests: 'no queue' } },
          { from: 'buyers', to: 'shop', label: '300 at once', note: 'The crowd arrives.' },
          { from: 'shop', to: 'db', label: 'long queue', kind: 'data', note: 'Most of the time is now spent waiting for a turn.', set: { db: 'hot' } },
          { from: 'shop', to: 'buyers', label: 'gave up', kind: 'error', note: 'The stopwatch never saw this.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'peak-load',
      text: 'Run a load test at the expected peak',
      correct: true,
      why: 'A tool such as k6 sends a spike of 300 checkouts at a production-like copy of the shop, with the payment company stubbed. Set pass or fail limits, such as 95% under 2 seconds and under 1% errors. The test shows the problem; the team still has to fix it, then run the test again.',
      flow: {
        label: 'A spike of three hundred checkouts on a copy of the shop shows the queue, and a rerun confirms the fix',
        w: 24,
        h: 10.5,
        nodes: [{ ...tests, label: 'load tool' }, { ...shop, label: 'shop copy' }, db, buyers],
        hops: [
          { from: 'tests', to: 'shop', label: '300 at once', note: 'The sale is rehearsed where no real shopper is hurt.' },
          { from: 'shop', to: 'tests', label: 'too slow', kind: 'error', note: 'The limit fails, and database graphs show the queue.', set: { shop: 'hot', db: 'hot' } },
          { at: 'shop', note: 'The team holds each connection for 40 ms instead of 200.', set: { db: 'normal' }, tag: { shop: 'tuned' } },
          { from: 'tests', to: 'shop', label: 'run it again', note: 'Same crowd, same limits.' },
          { from: 'shop', to: 'tests', label: 'about 1.2 s', kind: 'response', note: '30 rounds of 40 ms: the last shopper is served in time.', set: { shop: 'good', tests: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'A café with one coffee machine serves a single customer in a minute. That says nothing about a full coach pulling up. To know, you send in a coachload of friends before opening day and watch the queue.',
  costs:
    'You need a copy of the shop close to the real one, test data and a stand-in for payments, and someone to read the results. It proves only the crowd and the journey you scripted, so repeat it when either changes.',
  lesson: { track: 'testing', slug: 'load-testing-k6' },
  bottleneck: 'shop',
};
