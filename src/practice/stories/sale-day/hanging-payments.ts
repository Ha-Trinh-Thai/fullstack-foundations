import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: 'max 200 requests', x: 8, y: 3, kind: 'server' };
const pay: FlowNode = { id: 'pay', label: 'payments', sub: 'another company', x: 19, y: 3, kind: 'external' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 7.5, kind: 'db' };

export const hangingPayments: Scenario = {
  id: 'hanging-payments',
  title: 'The whole shop freezes at checkout',
  situation:
    'The payment provider usually answers in 0.4 seconds, but today it takes 30 seconds or more, and 50 checkouts start every second. Now even product pages fail to load. To protect their memory, the API servers accept at most 200 requests at once in total, and all 200 are taken, while CPU and Postgres are calm.',
  question: 'You cannot fix the payment provider. What do you do first?',
  problem: {
    label: 'Checkouts wait on a slow payment provider until the API servers have no room left for any other request',
    w: 24,
    h: 10.5,
    nodes: [shoppers, api, pay, db],
    hops: [
      { from: 'shop', to: 'api', label: '50 checkouts/s', note: 'Shoppers keep checking out.' },
      { from: 'api', to: 'pay', label: 'charge', note: 'An API server asks the provider to charge the card, then waits for the answer.' },
      { at: 'pay', note: 'The provider is slow to answer.', set: { pay: 'hot' }, tag: { pay: 'over 30 s' } },
      { at: 'api', note: 'Every checkout keeps its place while it waits. At 50 a second, all 200 places fill in 4 seconds.', set: { api: 'hot' }, tag: { api: '200 of 200' } },
      { from: 'api', to: 'shop', label: 'no page', kind: 'error', note: 'A shopper who only wanted to look at a product gets nothing.' },
    ],
  },
  options: [
    {
      id: 'retry-now',
      text: 'If a charge is slow, send it again straight away',
      correct: false,
      why: 'A retry can get past a brief glitch, when the call is safe to repeat. Retrying at once hits a struggling provider with even more work, while your places stay full. Charging a card is not safe to repeat without an idempotency key, so shoppers may pay twice.',
      flow: {
        label: 'The API servers resend slow charges, which loads the payment provider more and risks double charges',
        w: 24,
        h: 10.5,
        nodes: [shoppers, { ...api, tone: 'hot' }, { ...pay, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'pay', label: 'charge', note: 'After a second there is no answer. The server keeps waiting for this charge.' },
          { from: 'api', to: 'pay', label: 'charge again', note: 'It also sends the charge again at once, then once more, without giving up on the earlier ones.', tag: { pay: '3x the calls' } },
          { at: 'pay', note: 'The provider gets slower, and may charge the same card more than once.', set: { pay: 'down' }, tag: { pay: 'double charges' } },
          { at: 'api', note: 'Each checkout still holds its place, because no try has a time limit.', tag: { api: '200 of 200' } },
          { from: 'api', to: 'shop', label: 'no page', kind: 'error', note: 'The shop is still frozen.' },
        ],
      },
    },
    {
      id: 'short-timeout',
      text: 'Give up on a payment call after 3 seconds and tell the shopper',
      correct: true,
      why: 'At 50 checkouts a second and at most 3 seconds each, no more than 150 places are ever waiting on payments, so the rest of the shop keeps working. While the provider is this slow, card payments still will not be confirmed, but shoppers hear that in 3 seconds and everyone else can keep browsing.',
      flow: {
        label: 'The API servers give up on the payment provider after 3 seconds, so places are freed and pages load again',
        w: 24,
        h: 10.5,
        nodes: [shoppers, { ...api, tone: 'hot' }, { ...pay, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'pay', label: 'charge, max 3 s', note: 'Almost every normal answer arrives well within 3 seconds, so waiting longer is rarely worth it.' },
          { from: 'api', to: 'shop', label: 'not confirmed yet', kind: 'response', note: 'After 3 seconds the server stops waiting. It says the payment is not confirmed yet and asks the shopper not to pay again.' },
          { at: 'api', note: 'Each place is freed after 3 seconds at most, so no more than 150 are waiting.', set: { api: 'good' }, tag: { api: 'room again' } },
          { from: 'shop', to: 'api', label: 'GET /product', note: 'Shoppers who are only browsing get in again.' },
          { from: 'api', to: 'db', label: 'query', kind: 'data', note: 'Product pages load, even though payments is still slow.' },
        ],
      },
    },
    {
      id: 'add-servers',
      text: 'Double the number of API servers',
      correct: false,
      why: 'Doubling the servers gives you 200 more places, which buys about 4 seconds. At 50 checkouts a second and 30 seconds each, you would need about 1,500 places, and more if the provider slows down further. It would help if the servers were short of CPU, but they are not.',
      flow: {
        label: 'New API servers fill up with waiting payment calls just like the old ones',
        w: 24,
        h: 10.5,
        nodes: [shoppers, { ...api, tone: 'hot' }, { ...pay, tone: 'hot' }, db, { ...api, id: 'api2', label: 'new servers', y: 7.5 }],
        hops: [
          { from: 'shop', to: ['api', 'api2'], label: 'checkouts', note: 'The new servers take a share of the checkouts.' },
          { from: 'api2', to: 'pay', label: 'charge', note: 'They wait on the same slow provider.' },
          { at: 'api2', note: 'Within seconds their 200 places are full as well.', set: { api2: 'hot' }, tag: { api2: '200 of 200' } },
          { from: 'api', to: 'shop', label: 'no page', kind: 'error', note: 'Now the new servers are stuck too.' },
        ],
      },
    },
  ],
  explainSimply:
    'Your shop has a few phone lines. If staff stay on hold with the bank for half an hour each, no one else can call in. Hang up after a few minutes, tell the customer you will check and get back to them, and the lines stay free.',
  costs:
    'Any payment that takes longer than 3 seconds is cut off, even one that would have gone through. A timeout does not say the charge failed, so you need an idempotency key and a way to check what happened before charging again.',
  lesson: { track: 'system-design', slug: 'timeouts-retries' },
  bottleneck: 'api',
};
