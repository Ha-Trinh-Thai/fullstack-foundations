import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'order service', x: 8.5, y: 3.5, w: 4.5, kind: 'server' };
const pay: FlowNode = { id: 'pay', label: 'payment service', sub: 'own database', x: 18.5, y: 0.8, w: 4.8, kind: 'server' };
const stock: FlowNode = { id: 'stock', label: 'stock service', sub: 'own database', x: 18.5, y: 6.5, w: 4.8, kind: 'server' };
const own: FlowNode = { id: 'db', label: 'Postgres', sub: 'orders', x: 8.5, y: 7.8, w: 4.5, kind: 'db' };

export const paidNoStock: Scenario = {
  id: 'paid-no-stock',
  title: 'Charged for nothing',
  situation:
    'A shopper paid $16 for two Mugs, then was told they were sold out, and the $16 never came back. Stock and payments are now separate services, each with its own database. The order service charges the card first, then asks for the Mugs, and the answer was a definite "none left".',
  question: 'The money is taken and the Mugs are gone. What should checkout do when this happens?',
  problem: {
    label: 'The card is charged, the stock service then says sold out, and the charge stays',
    w: 24,
    h: 10.5,
    nodes: [shopper, api, pay, stock],
    hops: [
      { from: 'shop', to: 'api', label: 'buy 2 Mugs', note: 'The shopper places order 57.' },
      { from: 'api', to: 'pay', label: 'charge $16', note: 'The payment service takes the money and commits that in its own database.', tag: { pay: 'charged $16' } },
      { from: 'api', to: 'stock', label: 'reserve 2 Mugs', note: 'Only now does checkout ask for the Mugs.' },
      { from: 'stock', to: 'api', label: 'sold out', kind: 'error', note: 'This is a final answer, not a timeout.', set: { pay: 'hot' }, tag: { stock: '0 left' } },
      { from: 'api', to: 'shop', label: 'order failed', kind: 'error', note: 'The shopper has no Mugs, and the payment service still has the $16.' },
    ],
  },
  options: [
    {
      id: 'one-transaction',
      text: 'Wrap the charge and the stock call in one database transaction',
      correct: false,
      why: 'If payments and stock were tables in one database, one transaction would be the simpler and better fix. Here they are separate services with their own databases. A rollback in the order service undoes only its own rows, not what another service has already committed.',
      flow: {
        label: 'The order service rolls back its own rows, but the charge in the payment service stays',
        w: 24,
        h: 10.5,
        nodes: [shopper, api, { ...pay, tone: 'hot' }, stock, own],
        hops: [
          { from: 'api', to: 'db', label: 'BEGIN, order 57', kind: 'data', note: 'The order service opens a transaction in its own database.' },
          { from: 'api', to: 'pay', label: 'charge $16', note: 'The charge happens elsewhere and is committed there at once.', tag: { pay: 'charged $16' } },
          { from: 'api', to: 'stock', label: 'reserve 2 Mugs', note: 'The stock service is asked.' },
          { from: 'stock', to: 'api', label: 'sold out', kind: 'error', note: 'The answer is still no.' },
          { from: 'api', to: 'db', label: 'ROLLBACK', kind: 'data', note: 'Order 57 disappears here. The charge is untouched.', tag: { db: 'no order', pay: 'still charged' } },
        ],
      },
    },
    {
      id: 'saved-refund',
      text: 'Save each step, and refund the card when the stock says no',
      correct: true,
      why: 'This is a saga: each step has a planned undo, and the saved progress lets checkout finish the refund after a crash. The charge and the refund must both be safe to repeat, so send each with its own key, retry it, and alert a person if the refund keeps failing. Reserving stock before charging would avoid most of these refunds, but a later step can still fail.',
      flow: {
        label: 'Checkout saves its progress, sees the stock refusal and refunds the card',
        w: 24,
        h: 10.5,
        nodes: [shopper, api, { ...pay, tone: 'hot' }, stock, own],
        hops: [
          { from: 'api', to: 'db', label: 'save: charged', kind: 'data', note: 'The order service records how far checkout has got.', tag: { db: 'step saved' } },
          { from: 'api', to: 'stock', label: 'reserve 2 Mugs', note: 'The stock service is asked.' },
          { from: 'stock', to: 'api', label: 'sold out', kind: 'error', note: 'A real no turns checkout round: undo what was done.' },
          { from: 'api', to: 'pay', label: 'refund, key 57-undo', note: 'A refund is a new payment back. The key stops a retry from paying twice.', set: { pay: 'good' }, tag: { pay: 'refunded' } },
          { from: 'api', to: 'db', label: 'save: cancelled', kind: 'data', note: 'Only after the refund succeeds is the order marked finished.', tag: { db: 'cancelled' } },
          { from: 'api', to: 'shop', label: 'sold out, refunded', kind: 'response', note: 'The shopper is told the truth, and the money is on its way back.' },
        ],
      },
    },
    {
      id: 'retry-stock',
      text: 'Retry the stock call every few seconds until it says yes',
      correct: false,
      why: 'Retrying is right when the stock service times out or is briefly down. Here it answered clearly: there are no Mugs. Asking again changes nothing, and the shopper’s money stays taken while you ask.',
      flow: {
        label: 'Checkout keeps asking for stock that does not exist while the charge stays',
        w: 24,
        h: 10.5,
        nodes: [shopper, api, { ...pay, tone: 'hot' }, stock],
        hops: [
          { from: 'api', to: 'stock', label: 'reserve 2 Mugs', note: 'The first try.' },
          { from: 'stock', to: 'api', label: 'sold out', kind: 'error', note: 'No Mugs are left.' },
          { from: 'api', to: 'stock', label: 'again', note: 'A few seconds later, the same question.', tag: { api: 'retrying' } },
          { from: 'stock', to: 'api', label: 'sold out', kind: 'error', note: 'The same answer, for as long as the shelf is empty.', tag: { pay: 'still charged' } },
        ],
      },
    },
  ],
  explainSimply:
    'You book a holiday: the flight is paid, then the hotel turns out to be full. The travel agent cannot pretend you never paid. They write down where they got to and send your flight money back.',
  costs:
    'Every step and its undo must be safe to run twice, and checkout’s progress must be stored and watched. The shopper may see the charge and then the refund on their bank statement.',
  lesson: { track: 'backend', slug: 'dp-saga' },
  bottleneck: 'pay',
};
