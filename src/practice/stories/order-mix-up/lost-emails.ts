import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 1, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9, y: 1, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 1, kind: 'db' };
const mail: FlowNode = { id: 'mail', label: 'email service', sub: 'another company', x: 19, y: 7.5, kind: 'external' };

export const lostEmails: Scenario = {
  id: 'lost-emails',
  title: 'Paid, but no email',
  situation:
    'Twelve shoppers this week have an order but never got a confirmation email. The API commits the order and then calls the email service. Each missing email matches a moment when a server was restarted, for a deploy or because it ran out of memory.',
  question: 'How do you make sure every saved order gets its email?',
  problem: {
    label: 'The server dies after saving the order and before asking for the email, so no email is ever sent',
    w: 24,
    h: 10.5,
    nodes: [shopper, api, db, mail],
    hops: [
      { from: 'shop', to: 'api', label: 'POST /orders', note: 'A shopper places order 42.' },
      { from: 'api', to: 'db', label: 'save order 42', kind: 'data', note: 'The order is committed. It now exists.', tag: { db: 'order 42' } },
      { at: 'api', note: 'The server is restarted before it reaches the next line, which sends the email.', set: { api: 'down' }, tag: { api: 'restarted' } },
      { at: 'mail', note: 'The email service is never asked, and nothing records that it should have been.', set: { mail: 'hot' }, tag: { mail: 'no email' } },
    ],
  },
  options: [
    {
      id: 'email-first',
      text: 'Send the email first, then save the order',
      correct: false,
      why: 'This way a saved order can never be missing its email. It swaps one gap for another: if saving fails or the server dies, the shopper has a confirmation for an order that does not exist. Checkout also waits on the email company.',
      flow: {
        label: 'The email goes out, then saving fails, so it confirms an order that does not exist',
        w: 24,
        h: 10.5,
        nodes: [shopper, api, db, { ...mail, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'A shopper places order 42.' },
          { from: 'api', to: 'mail', label: 'send email', note: 'The email goes out at once.', tag: { mail: 'sent' } },
          { from: 'api', to: 'db', label: 'save fails', kind: 'error', note: 'The database rejects the order, and an email cannot be taken back.', tag: { db: 'no order' } },
          { at: 'mail', note: 'The shopper now holds a confirmation for nothing.', tag: { mail: 'false email' } },
        ],
      },
    },
    {
      id: 'retry-memory',
      text: 'Keep unsent emails in a list in the server’s memory and retry them',
      correct: false,
      why: 'Retrying helps when the email service fails for a moment and the server keeps running. But your problem is the server stopping. A list in memory disappears with it.',
      flow: {
        label: 'The list of emails to retry is lost when the server restarts',
        w: 24,
        h: 10.5,
        nodes: [shopper, api, db, { ...mail, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'POST /orders', note: 'A shopper places order 42.' },
          { from: 'api', to: 'db', label: 'save order 42', kind: 'data', note: 'The order is committed.' },
          { at: 'api', note: 'The server notes in memory that it still has an email to send.', tag: { api: '1 to send' } },
          { at: 'api', note: 'A restart wipes the memory.', set: { api: 'down' }, tag: { api: 'list gone' } },
          { at: 'api', note: 'The new process starts with an empty list.', set: { api: 'normal' }, tag: { api: 'empty list' } },
          { at: 'mail', note: 'Order 42 still gets no email.', tag: { mail: 'no email' } },
        ],
      },
    },
    {
      id: 'outbox',
      text: 'Save an email job in the same transaction as the order, and let a worker send it',
      correct: true,
      why: 'This is the transactional outbox: order and job are saved together or not at all, and the job waits in Postgres until a worker has sent it. The worker can send twice if it dies after sending but before marking the job done. So give the email service a key for each order if it accepts one, or accept a rare duplicate.',
      flow: {
        label: 'The email job is saved with the order, so a worker sends it even after the API restarts',
        w: 24,
        h: 10.5,
        nodes: [shopper, api, db, { ...mail, tone: 'hot' }, { id: 'worker', label: 'worker', sub: 'checks for jobs', x: 9, y: 7.5, kind: 'worker' }],
        hops: [
          { from: 'api', to: 'db', label: 'order 42 + job', kind: 'data', note: 'One transaction writes both rows.', tag: { db: 'job waiting' } },
          { at: 'api', note: 'The server is restarted, which no longer matters for this email.', set: { api: 'down' }, tag: { api: 'restarted' } },
          { from: 'worker', to: 'db', label: 'unsent jobs?', note: 'A separate process asks for work, again and again.' },
          { from: 'db', to: 'worker', label: 'job for 42', kind: 'data', note: 'The job survived, because it is stored data.' },
          { from: 'worker', to: 'mail', label: 'send, key 42', note: 'It sends the email with a key, so a repeat can be recognised.', set: { mail: 'good' }, tag: { mail: 'sent' } },
          { from: 'worker', to: 'db', label: 'mark job sent', kind: 'data', note: 'Only now is the job ticked off.', tag: { db: 'job done' } },
        ],
      },
    },
  ],
  explainSimply:
    'Instead of trusting your memory to post a letter, you drop a note in a tray as you file the order. Someone empties the tray and crosses off a note only after posting it. Now and then they may post one twice, but none is forgotten.',
  costs:
    'You now run a worker, watch the age of the oldest unsent job and delete old rows. If you run several workers, each must lock the jobs it takes so that two do not send the same one. Emails leave a moment later, and the sending must cope with happening twice.',
  lesson: { track: 'backend', slug: 'dp-outbox' },
  bottleneck: 'mail',
};
