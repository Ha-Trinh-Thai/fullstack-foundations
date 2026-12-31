import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shop: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4.8, w: 3.4, h: 2, kind: 'client' };
const lb: FlowNode = { id: 'lb', label: 'load balancer', x: 9.5, y: 4.8, w: 5, h: 2, kind: 'plain' };
const old: FlowNode = { id: 'old', label: 'old version', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'server' };
const next: FlowNode = { id: 'new', label: 'new version', x: 19, y: 9.3, w: 4.5, h: 2, kind: 'server' };
const staging: FlowNode = { id: 'stg', label: 'staging', sub: 'made-up orders', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'server' };
const metrics: FlowNode = { id: 'met', label: 'error rates', sub: 'per version', x: 9.5, y: 9.3, w: 5, h: 2, kind: 'db' };

export const everyoneAtOnce: Scenario = {
  id: 'everyone-at-once',
  title: 'Every customer finds the bug',
  situation:
    'Three recent releases passed every test on staging and then failed on things only real shoppers have, such as very old accounts or unusual addresses. Each time the deploy put the new version on all servers, so every customer could hit the bug. The shop takes about 60 orders a minute, and both versions can use the same database.',
  question: 'How do you make the next such bug hurt far fewer people?',
  problem: {
    label: 'A release that passed staging goes to every server and every shopper can hit its bug',
    w: 24,
    h: 11.6,
    nodes: [shop, lb, old, next, staging],
    hops: [
      { from: 'stg', to: 'lb', label: 'all green', kind: 'response', note: 'Staging has only made-up orders, and every test passes.' },
      { from: 'lb', to: 'new', label: 'everyone', note: 'The new version takes all the traffic.', tag: { new: '100%' } },
      { from: 'new', to: 'lb', label: 'errors', kind: 'error', note: 'A real old account runs into a bug.', set: { new: 'hot' } },
      { from: 'lb', to: 'shop', label: 'failed orders', kind: 'error', note: 'Any shopper can be hit until someone notices.', set: { shop: 'hot' }, tag: { shop: 'all exposed' } },
    ],
  },
  options: [
    {
      id: 'canary',
      text: 'Give each release to 5% of shoppers before the rest',
      correct: true,
      why: 'One extra server runs the new version and gets about 3 orders a minute. You compare its error rate with the old version at the same moment, and widen the share only if it is no worse. Keep each shopper on one version, and wait long enough to see enough orders.',
      flow: {
        label: 'Five percent of shoppers get the new version, its errors are compared with the old one and it is withdrawn',
        w: 24,
        h: 11.6,
        nodes: [shop, lb, old, next, staging, metrics],
        hops: [
          { from: 'lb', to: 'old', label: '95%', note: 'Most shoppers stay on the version that works.' },
          { from: 'lb', to: 'new', label: '5%', note: 'A few real shoppers try the new one.', tag: { new: 'on trial' } },
          { from: 'new', to: 'met', label: 'more errors', kind: 'error', note: 'Its error rate is clearly worse than the old version’s.', set: { new: 'hot' } },
          { from: 'met', to: 'lb', label: 'stop', kind: 'event', note: 'The share goes back to zero.', tag: { new: '0%' } },
          { from: 'lb', to: 'shop', label: 'old version', kind: 'response', note: 'Few were hit, and everyone is served by the old version again.', set: { shop: 'good' }, tag: { shop: 'few hit' } },
        ],
      },
    },
    {
      id: 'longer-staging',
      text: 'Keep each release on staging for a week before shipping',
      correct: false,
      why: 'Time on staging helps with faults that appear slowly under the traffic staging has, such as a scheduled job. Staging has no old accounts or unusual addresses, so a week shows the same green result. Releases only arrive later and larger.',
      flow: {
        label: 'A week on staging shows nothing new and the bug reaches everyone later',
        w: 24,
        h: 11.6,
        nodes: [shop, lb, old, next, staging],
        hops: [
          { at: 'stg', note: 'For a week the same made-up orders pass.', tag: { stg: '7 days green' } },
          { from: 'stg', to: 'lb', label: 'approved', kind: 'response', note: 'Nothing new was learned.' },
          { from: 'lb', to: 'new', label: 'everyone', note: 'All traffic moves over.', set: { new: 'hot' } },
          { from: 'lb', to: 'shop', label: 'failed orders', kind: 'error', note: 'Real shoppers find the bug as before.', set: { shop: 'hot' } },
        ],
      },
    },
    {
      id: 'second-approval',
      text: 'Require a second developer to approve every release',
      correct: false,
      why: 'A second reader catches some mistakes that are visible in the code. These bugs depend on data that neither person is looking at. After approval the release still goes to everyone at once.',
      flow: {
        label: 'A second developer approves and the bug still reaches every shopper',
        w: 24,
        h: 11.6,
        nodes: [shop, lb, old, next, staging],
        hops: [
          { from: 'stg', to: 'lb', label: 'approved twice', kind: 'response', note: 'Two people find the code reasonable.' },
          { from: 'lb', to: 'new', label: 'everyone', note: 'All traffic moves over.', set: { new: 'hot' } },
          { from: 'lb', to: 'shop', label: 'failed orders', kind: 'error', note: 'Neither of them could see the old account in the data.', set: { shop: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'Before serving a new soup to the whole dining room, you let one table order it. If they frown while the other tables are happy, you take it off the menu.',
  costs:
    'Releases are slower, and you need traffic splitting and error figures for each version. A rare bug may not show up in the small share, and whatever the trial server writes, such as charges or emails, is real.',
  lesson: { track: 'devops', slug: 'ops-canary' },
  bottleneck: 'shop',
};
