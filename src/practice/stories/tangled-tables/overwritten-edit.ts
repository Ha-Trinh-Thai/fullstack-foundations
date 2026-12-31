import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ana: FlowNode = { id: 'ana', label: 'Ana', x: 0.3, y: 1, w: 3, kind: 'client' };
const ben: FlowNode = { id: 'ben', label: 'Ben', x: 0.3, y: 6.5, w: 3, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'mug row', x: 19, y: 3.5, kind: 'db' };

export const overwrittenEdit: Scenario = {
  id: 'overwritten-edit',
  title: 'Ana’s new price vanished',
  situation:
    'Ben from the shop team opens the mug’s edit form at 10:00 and his colleague Ana at 10:01; she raises the price from 8.00 to 10.00 and saves. At 10:05 Ben saves a new description, and his form, which writes the name, price and description in one `UPDATE`, puts 8.00 back without any warning. Staff keep forms open for up to 30 minutes, and every sale changes the stock on that same row.',
  question: 'How do you stop one person’s save from silently undoing another’s?',
  problem: {
    label: 'Ben’s form still holds the old price, so his save writes it over the new price Ana saved',
    w: 24,
    h: 10,
    nodes: [ana, ben, api, db],
    hops: [
      { from: 'api', to: ['ana', 'ben'], label: 'form: 8.00', kind: 'response', note: 'Ben gets the form at 10:00 and Ana at 10:01. Both show a price of 8.00.' },
      { from: 'ana', to: 'api', label: 'save 10.00', note: 'She raises the price and saves.' },
      { from: 'api', to: 'db', label: 'UPDATE', kind: 'data', note: 'The row now holds Ana’s price.', tag: { db: '10.00' } },
      { from: 'ben', to: 'api', label: 'text + 8.00', note: 'At 10:05 Ben saves his new text, and the old price goes with it.' },
      { from: 'api', to: 'db', label: 'UPDATE', kind: 'data', note: 'The price is 8.00 again. Nobody is told.', set: { db: 'hot' }, tag: { db: 'price lost' } },
    ],
  },
  options: [
    {
      id: 'version',
      text: 'Save only if the row still has the version we opened',
      correct: true,
      why: 'Give the row a `version` number, send it with the form and save with `WHERE id = 1 AND version = 7`, raising it by one. Ana’s save makes it 8, so Ben’s changes no rows and he is told to look again. Only form saves raise the version: if sales did too, busy products could hardly ever be edited.',
      flow: {
        label: 'Ana’s save moves the version on, so Ben’s stale save changes no rows and he is warned',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: ['ana', 'ben'], label: 'version 7', kind: 'response', note: 'Both forms now carry the version they were read at.' },
          { from: 'ana', to: 'api', label: 'save, v7', note: 'Ana saves her new price.' },
          { from: 'api', to: 'db', label: 'save if 7', kind: 'data', note: 'The version matches, so the price is saved and the version becomes 8.', tag: { db: 'version 8' } },
          { from: 'ben', to: 'api', label: 'save, v7', note: 'Ben saves his text from the older form.' },
          { from: 'api', to: 'db', label: 'save if 7', kind: 'data', note: 'No row has version 7 any more, so nothing is written.', set: { db: 'good' }, tag: { db: '10.00 kept' } },
          { from: 'api', to: 'ben', label: 'look again', kind: 'error', note: 'Ben is told the product changed. He sees the latest price and redoes his text.' },
        ],
      },
    },
    {
      id: 'transaction',
      text: 'Put every part of a save inside one transaction',
      correct: false,
      why: 'A transaction helps when a save has several statements that must all happen or none. Each save here is already one complete statement. Ben’s old price was read five minutes before his transaction would even begin.',
      flow: {
        label: 'Each save commits cleanly inside its transaction, and Ben still writes the old price',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'save 10.00', note: 'Ana saves her new price.' },
          { from: 'api', to: 'db', label: 'BEGIN, save', kind: 'data', note: 'Her transaction runs and commits.', tag: { db: '10.00' } },
          { from: 'ben', to: 'api', label: 'text + 8.00', note: 'Ben saves later, with the values already in his form.' },
          { from: 'api', to: 'db', label: 'BEGIN, save', kind: 'data', note: 'His transaction is perfectly valid, so Postgres accepts it.', tag: { db: '8.00' } },
          { from: 'api', to: 'ben', label: 'saved', kind: 'response', note: 'Ana’s price is gone, as before.', tag: { db: 'price lost' } },
        ],
      },
    },
    {
      id: 'lock-row',
      text: 'Lock the product row for as long as the form is open',
      correct: false,
      why: 'This would stop the overwrite, and a row lock suits a change that is read and written within milliseconds. But a form can stay open for 30 minutes, holding a transaction and a connection all that time. Sales of the mug would have to wait for it, and a forgotten tab would block them.',
      flow: {
        label: 'The open form holds the row lock, so sales of the mug queue up behind it',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'open form', note: 'Ben opens the form and goes for coffee.' },
          { from: 'api', to: 'db', label: 'lock row', kind: 'data', note: 'A transaction locks the mug row and stays open.', tag: { db: 'locked' } },
          { from: 'ana', to: 'api', label: 'open form', note: 'Ana wants to change the price. Her form asks for the same lock.' },
          { from: 'api', to: 'db', label: 'lock row', kind: 'data', note: 'She has to wait until Ben is done.', tag: { db: 'Ana waits' } },
          { from: 'api', to: 'db', label: 'sell a mug', kind: 'data', note: 'A sale must lower the stock on that row, so it waits too.', tag: { db: 'sales wait' } },
          { at: 'api', note: 'Checkouts for the mug hang until their requests time out, while the form stays open.', tag: { api: 'sales stuck' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two people copy a shared shopping list, then each replaces the original with their copy. Instead, number the list. If the number moved since you copied it, you read the new one before changing it.',
  costs:
    'The second person has to look again and redo their change, which is some extra work and some screen design. Every screen or script that edits these fields must check and raise the version. The form must not write the stock: sales do not raise the version, so the check would not notice them.',
  lesson: { track: 'system-design', slug: 'transactions' },
  bottleneck: 'db',
};
