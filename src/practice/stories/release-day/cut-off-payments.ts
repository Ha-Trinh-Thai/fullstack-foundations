import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shop: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4.8, w: 3.4, h: 2, kind: 'client' };
const api1: FlowNode = { id: 'api1', label: 'api-1', x: 9.5, y: 4.8, w: 5, h: 2, kind: 'server' };
const pay: FlowNode = { id: 'pay', label: 'payments', sub: 'about 2 s each', x: 19, y: 4.8, w: 4.5, h: 2, kind: 'external' };
const deploy: FlowNode = { id: 'dep', label: 'deploy job', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'worker' };
const api2: FlowNode = { id: 'api2', label: 'api-2', x: 9.5, y: 8.7, w: 5, h: 2, kind: 'server' };

export const cutOffPayments: Scenario = {
  id: 'cut-off-payments',
  title: 'Payments cut off halfway',
  situation:
    'At every deploy a few shoppers get an error in the middle of paying, although some of them are still charged. A payment takes about 2 seconds, orders arrive day and night from several countries, and the servers are replaced one at a time. The log shows that the old process exits the instant it is told to stop, with requests still waiting for an answer.',
  question: 'What do you change so that a deploy stops hurting shoppers?',
  problem: {
    label: 'The deploy tells api-1 to stop and it exits at once while a payment is still waiting for an answer',
    w: 24,
    h: 11,
    nodes: [shop, api1, pay, deploy],
    hops: [
      { from: 'shop', to: 'api1', label: 'pay', note: 'A shopper confirms an order.' },
      { from: 'api1', to: 'pay', label: 'charge', note: 'The server asks the provider and waits about 2 seconds.', tag: { api1: 'waiting' } },
      { from: 'dep', to: 'api1', label: 'stop', kind: 'event', note: 'The deploy replaces this server. The process exits at once.', set: { api1: 'down' }, tag: { api1: 'exited' } },
      { from: 'api1', to: 'shop', label: 'connection lost', kind: 'error', note: 'The shopper sees an error, but the provider may still take the money.' },
    ],
  },
  options: [
    {
      id: 'at-night',
      text: 'Deploy only late at night, when the shop is quieter',
      correct: false,
      why: 'A quiet hour is a sensible time for a risky change, because fewer people are hit. Here orders arrive all night from other countries, so there is no empty moment. Each deploy still cuts off whoever is paying, and fixes have to wait until night.',
      flow: {
        label: 'A deploy at night still cuts off the shopper who is paying at that moment',
        w: 24,
        h: 11,
        nodes: [shop, api1, pay, deploy],
        hops: [
          { at: 'dep', note: 'The deploy now waits until 03:00.', tag: { dep: 'at 03:00' } },
          { from: 'shop', to: 'api1', label: 'pay', note: 'It is daytime for this shopper abroad.' },
          { from: 'api1', to: 'pay', label: 'charge', note: 'The payment needs its usual 2 seconds.' },
          { from: 'dep', to: 'api1', label: 'stop', kind: 'event', note: 'The process exits just as before.', set: { api1: 'down' }, tag: { api1: 'exited' } },
          { from: 'api1', to: 'shop', label: 'connection lost', kind: 'error', note: 'Fewer people are hit, but it still happens.' },
        ],
      },
    },
    {
      id: 'more-servers',
      text: 'Run four servers instead of two, so each holds fewer',
      correct: false,
      why: 'More servers help when the shop is short of capacity, or one server leaving overloads the rest. Here every server is still replaced, and each drops whatever it is holding. The same payments are only spread over more places.',
      flow: {
        label: 'With more servers each holds fewer payments, but every one still drops them when it is replaced',
        w: 24,
        h: 11,
        nodes: [shop, api1, pay, deploy, api2],
        hops: [
          { at: 'api1', note: 'Four servers now share the same shoppers.', tag: { api1: '1 of 4' } },
          { from: 'shop', to: ['api1', 'api2'], label: 'pay', note: 'Each server holds some of the payments.' },
          { from: 'dep', to: 'api1', label: 'stop', kind: 'event', note: 'One is replaced and exits at once.', set: { api1: 'down' }, tag: { api1: 'exited' } },
          { from: 'dep', to: 'api1', label: 'next server', kind: 'event', note: 'The other three follow, each dropping its own payments.', tag: { api1: 'payments lost' } },
        ],
      },
    },
    {
      id: 'drain',
      text: 'Stop taking new requests, then finish the open ones',
      correct: true,
      why: 'When told to stop, the server keeps answering for about 5 seconds while the load balancer learns to send shoppers elsewhere. Then it accepts nothing new, completes what it holds and exits. A hard timer, set below the time the platform allows before killing it, ends anything that hangs.',
      flow: {
        label: 'The stopping server sends new shoppers to the other one, completes its open payment and only then exits',
        w: 24,
        h: 11,
        nodes: [shop, api1, pay, deploy, api2],
        hops: [
          { from: 'shop', to: 'api1', label: 'pay', note: 'A payment is under way.' },
          { from: 'dep', to: 'api1', label: 'stop', kind: 'event', note: 'The server hears the signal and does not exit yet.', set: { api1: 'active' }, tag: { api1: 'draining' } },
          { from: 'shop', to: 'api2', label: 'new orders', note: 'Over the next few seconds the load balancer stops sending new shoppers to api-1.' },
          { from: 'api1', to: 'pay', label: 'charge', note: 'api-1 completes the payment it already holds.' },
          { from: 'api1', to: 'shop', label: 'paid', kind: 'response', note: 'The shopper gets an answer.', set: { api1: 'good' }, tag: { api1: 'then exits' } },
        ],
      },
    },
  ],
  explainSimply:
    'A shop assistant whose shift ends does not walk out halfway through ringing up your bag. They stop calling the next person over, serve whoever is already at the till, and then go home.',
  costs:
    'Deploys take a little longer, and the app needs shutdown code that someone tests. A crash, a power cut or a payment slower than the timer still cuts a shopper off, so payments should also be safe to retry without charging twice.',
  lesson: { track: 'devops', slug: 'k8s-probes-lifecycle' },
  bottleneck: 'api1',
};
