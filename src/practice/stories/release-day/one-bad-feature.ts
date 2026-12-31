import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'the team', x: 0.3, y: 4.8, w: 4.2, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 9.5, y: 4.8, w: 5, h: 2, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'shoppers', x: 19, y: 4.8, w: 4.5, h: 2, kind: 'client' };
const flag: FlowNode = { id: 'flag', label: 'gift wrap flag', sub: 'read while running', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'pattern' };
const branch: FlowNode = { id: 'br', label: 'feature branch', x: 9.5, y: 9.3, w: 5, h: 2, kind: 'plain' };

export const oneBadFeature: Scenario = {
  id: 'one-bad-feature',
  title: 'One bug takes two good features with it',
  situation:
    'One release brought saved carts, a new search and gift wrapping. Gift wrapping passed its tests but broke checkout for some real orders, and the only way out was to undo the whole release, taking the two healthy features away too. Next month the team wants to ship another feature that is just as risky.',
  question: 'How should the team ship that next feature?',
  problem: {
    label: 'Undoing the release to remove broken gift wrapping also removes saved carts and the new search',
    w: 24,
    h: 11.6,
    nodes: [dev, api, shop],
    hops: [
      { from: 'dev', to: 'api', label: '3 features', kind: 'data', note: 'All three go live in one release.', tag: { api: 'new release' } },
      { from: 'api', to: 'shop', label: 'checkout error', kind: 'error', note: 'Gift wrapping fails for some orders.', set: { api: 'hot' } },
      { from: 'dev', to: 'api', label: 'undo release', kind: 'event', note: 'The old version comes back as a whole.', tag: { api: 'old release' } },
      { from: 'api', to: 'shop', label: '2 features gone', kind: 'error', note: 'Saved carts and search disappear although they worked.' },
    ],
  },
  options: [
    {
      id: 'monthly',
      text: 'Release once a month, after a longer round of tests',
      correct: false,
      why: 'More testing time can catch more of the mistakes someone thinks to test. But a monthly release collects more features, so undoing it takes away even more. A bug that needs real orders still gets through.',
      flow: {
        label: 'A monthly release holds more features, so undoing it removes even more',
        w: 24,
        h: 11.6,
        nodes: [dev, api, shop],
        hops: [
          { at: 'dev', note: 'Changes pile up for a month.', tag: { dev: '12 features' } },
          { from: 'dev', to: 'api', label: 'big release', kind: 'data', note: 'They all go live together.' },
          { from: 'api', to: 'shop', label: 'checkout error', kind: 'error', note: 'One of them fails on real orders.', set: { api: 'hot' } },
          { from: 'dev', to: 'api', label: 'undo release', kind: 'event', note: 'All twelve disappear, the good ones too.', tag: { api: '11 good lost' } },
        ],
      },
    },
    {
      id: 'switch',
      text: 'Put the new feature behind a switch you can flip',
      correct: true,
      why: 'The code is deployed with the feature off, then turned on when you choose. If it breaks, you turn that one feature off in seconds and the rest of the release stays. For this to work, the app must read the setting while running, and "off" must be the old, tested path.',
      flow: {
        label: 'The risky feature is turned on and later off by a flag while the rest of the release stays live',
        w: 24,
        h: 11.6,
        nodes: [dev, api, shop, flag],
        hops: [
          { from: 'dev', to: 'api', label: 'deploy, off', kind: 'data', note: 'The new code is live but nobody sees it yet.' },
          { from: 'dev', to: 'flag', label: 'turn on', kind: 'event', note: 'The team releases it when ready.', tag: { flag: 'on' } },
          { from: 'api', to: 'shop', label: 'checkout error', kind: 'error', note: 'It turns out to be broken.', set: { api: 'hot' } },
          { from: 'dev', to: 'flag', label: 'turn off', kind: 'event', note: 'One change, with no deploy.', tag: { flag: 'off' } },
          { from: 'api', to: 'shop', label: 'checkout works', kind: 'response', note: 'Checkout takes the old path. Everything else stays.', set: { api: 'good' } },
        ],
      },
    },
    {
      id: 'long-branch',
      text: 'Keep it on its own branch until it is fully tested',
      correct: false,
      why: 'A branch keeps unfinished code away from shoppers. The longer it lives, the harder the merge, and tests on a branch do not have real orders. Once merged and released, you are back to undoing the whole release.',
      flow: {
        label: 'The long-lived branch drifts, is merged in one go and fails like before',
        w: 24,
        h: 11.6,
        nodes: [dev, api, shop, branch],
        hops: [
          { from: 'dev', to: 'br', label: 'weeks of work', note: 'Meanwhile the main code moves on.', tag: { br: 'drifting' } },
          { from: 'br', to: 'api', label: 'merge, release', kind: 'data', note: 'A large change arrives all at once.' },
          { from: 'api', to: 'shop', label: 'checkout error', kind: 'error', note: 'Real orders still find a bug.', set: { api: 'hot' } },
          { from: 'dev', to: 'api', label: 'undo release', kind: 'event', note: 'Anything released with it goes too.', tag: { api: 'all undone' } },
        ],
      },
    },
  ],
  explainSimply:
    'A new lamp in your house gets its own light switch. If it starts to flicker, you switch off that lamp instead of cutting the power to the whole house.',
  costs:
    'Both paths must be tested while the flag exists, and the flag should be removed once the feature has proved itself. Turning it off does not repair orders or data the broken code already wrote.',
  lesson: { track: 'devops', slug: 'ops-feature-flags' },
  bottleneck: 'api',
};
