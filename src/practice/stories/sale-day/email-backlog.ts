import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API servers', x: 0.3, y: 3.5, kind: 'server' };
const queue: FlowNode = { id: 'q', label: 'email queue', x: 8, y: 3.5, kind: 'queue' };
const sender: FlowNode = { id: 'w', label: 'sender', sub: '0.5 s per email', x: 14, y: 3.5, kind: 'worker' };
const mail: FlowNode = { id: 'mail', label: 'email provider', sub: 'max 20/s', x: 20.2, y: 3.5, w: 3.5, h: 2, kind: 'external' };

export const emailBacklog: Scenario = {
  id: 'email-backlog',
  title: 'Confirmations fall further and further behind',
  situation:
    'Overnight you moved confirmation emails out of checkout into a queue that holds up to 50,000 messages. One small program takes them off and sends them one at a time, waiting the usual 0.5 seconds for the email provider, which allows your account 20 emails a second. Orders now arrive at 8 a second, and after an hour 21,600 emails are waiting.',
  question: 'Shoppers ask where their confirmation is. What do you do?',
  problem: {
    label: 'Eight emails a second join the queue and only two a second leave it',
    w: 24,
    h: 9,
    nodes: [api, queue, sender, mail],
    hops: [
      { from: 'api', to: 'q', label: '8 emails/s', kind: 'event', note: 'Each paid order adds one email.' },
      { from: 'q', to: 'w', label: '2 emails/s', kind: 'event', note: 'One send takes half a second, so one at a time means 2 a second.' },
      { from: 'w', to: 'mail', label: 'send', note: 'The provider is well within its limit and answers at its normal speed.', tag: { mail: '2 of 20/s' } },
      { at: 'q', note: 'The queue grows by 6 a second, so an email added now waits about 3 hours.', set: { q: 'hot' }, tag: { q: '21,600 waiting' } },
    ],
  },
  options: [
    {
      id: 'bigger-queue',
      text: 'Raise the queue’s size limit so it can hold far more emails',
      correct: false,
      why: 'A higher limit helps a burst that is about to overflow and will end soon, and this queue will reach 50,000 in about 80 minutes. It sends nothing faster. While orders keep coming, the wait only gets longer.',
      flow: {
        label: 'A longer queue loses nothing but the wait keeps growing',
        w: 24,
        h: 9,
        nodes: [api, { ...queue, tone: 'hot' }, sender, mail],
        hops: [
          { at: 'q', note: 'The queue may now hold ten times as much.', tag: { q: 'max 500,000' } },
          { from: 'api', to: 'q', label: '8 emails/s', kind: 'event', note: 'Orders keep arriving.' },
          { from: 'q', to: 'w', label: '2 emails/s', kind: 'event', note: 'Sending is exactly as fast as before.' },
          { at: 'q', note: 'After two hours 43,200 are waiting, and the newest will wait 6 hours.', tag: { q: '43,200 waiting' } },
        ],
      },
    },
    {
      id: 'more-senders',
      text: 'Run eight of these senders, all taking from the same queue',
      correct: true,
      why: 'Eight senders manage 16 emails a second, twice the arrival rate and still under the provider’s 20. The spare 8 a second clear 21,600 waiting emails in about 45 minutes. At 0.5 seconds each, ten senders is the ceiling: beyond 20 a second the provider refuses the extra sends.',
      flow: {
        label: 'Eight senders take 16 emails a second, so the backlog shrinks',
        w: 24,
        h: 9,
        nodes: [api, { ...queue, tone: 'hot' }, { ...sender, label: '8 senders' }, mail],
        hops: [
          { from: 'api', to: 'q', label: '8 emails/s', kind: 'event', note: 'Orders arrive as before.' },
          { from: 'q', to: 'w', label: '16 emails/s', kind: 'event', note: 'Each message goes to one of the eight senders.' },
          { from: 'w', to: 'mail', label: 'send', note: '16 a second is under the limit of 20.', tag: { mail: '16 of 20/s' } },
          { at: 'q', note: 'The queue shrinks by 8 a second and is empty in about 45 minutes.', set: { q: 'good' }, tag: { q: 'draining' } },
        ],
      },
    },
    {
      id: 'restart-sender',
      text: 'Restart the sender to clear whatever is slowing it down',
      correct: false,
      why: 'A restart helps a program that is stuck or has grown slow. This one is sending steadily at its normal 0.5 seconds. It comes back at the same speed, and the email it was sending may go out twice.',
      flow: {
        label: 'The restarted sender works at the same speed as before',
        w: 24,
        h: 9,
        nodes: [api, { ...queue, tone: 'hot' }, sender, mail],
        hops: [
          { at: 'w', note: 'You restart the program. For a moment nothing is sent at all.', set: { w: 'down' }, tag: { w: 'restarting' } },
          { from: 'api', to: 'q', label: '8 emails/s', kind: 'event', note: 'The queue keeps filling.' },
          { from: 'q', to: 'w', label: '2 emails/s', kind: 'event', note: 'It returns and sends one at a time, as before.', set: { w: 'normal' }, tag: { w: 'same speed' } },
          { at: 'q', note: 'The backlog is a little bigger than before the restart.', tag: { q: 'still growing' } },
        ],
      },
    },
  ],
  explainSimply:
    'One person is stuffing envelopes while letters pile up much faster. A bigger in-tray holds more of the pile. More people at the table make it shrink, as long as the post office can take what they hand in.',
  costs:
    'There are more processes to run and watch, and emails may go out in a different order. A message can be delivered twice after a failure, so record which order emails were sent. Alert on the age of the oldest message, and share the provider’s limit with your other emails.',
  lesson: { track: 'system-design', slug: 'queues' },
  bottleneck: 'q',
};
