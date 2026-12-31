import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const newcomer: FlowNode = { id: 'new', label: 'new visitor', x: 0.3, y: 1, w: 5, h: 2, kind: 'client' };
const early: FlowNode = { id: 'early', label: 'earlier visitor', x: 0.3, y: 6, w: 5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 10, y: 3.5, w: 4.5, h: 2, kind: 'server' };
const redis: FlowNode = { id: 'redis', label: 'Redis', x: 19, y: 3.5, w: 4, h: 2, kind: 'cache' };

export const stuckRedirect: Scenario = {
  id: 'stuck-redirect',
  title: 'The link that would not change',
  situation:
    'A short link in an email pointed to the wrong sale page, and you have corrected it in Postgres and Redis. The shop answers short links with `301`, and new visitors now land correctly. People who clicked before the correction still reach the old page, and their next click sends nothing to your servers.',
  question: 'You will correct links again. How should the shop answer them, so the next correction reaches people who have clicked before?',
  problem: {
    label: 'New visitors reach the right page, while an earlier browser follows its remembered redirect without asking',
    w: 24,
    h: 9,
    nodes: [newcomer, early, api, redis],
    hops: [
      { from: 'new', to: 'api', label: 'open link', note: 'A first click reaches the shop.' },
      { from: 'api', to: 'redis', label: 'find target', note: 'Redis holds the corrected page.' },
      { from: 'api', to: 'new', label: '301 right page', kind: 'response', note: 'New visitors are fine.' },
      { at: 'early', note: 'This browser saved the first `301` answer, so it goes straight to the old page.', set: { early: 'hot' }, tag: { early: 'old page' } },
    ],
  },
  options: [
    {
      id: 'clear-redis',
      text: 'Clear the link out of Redis each time its target is changed',
      correct: false,
      why: 'Clearing Redis is the right habit when the cache still holds an old target. Here Redis already has the new one, and new visitors prove it. The old answer is stored in the browser, which does not ask the shop at all.',
      flow: {
        label: 'Redis is cleared and refilled, but the earlier browser never contacts the shop',
        w: 24,
        h: 9,
        nodes: [newcomer, { ...early, tone: 'hot' }, api, redis],
        hops: [
          { from: 'api', to: 'redis', label: 'delete the link', note: 'The entry is removed and filled again with the same new target.' },
          { from: 'new', to: 'api', label: 'open link', note: 'New visitors still land correctly.' },
          { at: 'early', note: 'The earlier browser sends nothing, so it cannot notice.', tag: { early: 'old page' } },
        ],
      },
    },
    {
      id: 'temporary',
      text: 'Answer with `302`, a redirect that means only for now',
      correct: true,
      why: 'A `302` tells the browser to use this address for now and to keep asking the shop, as long as you add no long cache lifetime. After the next correction, the next click gets the new target. Browsers that already hold the `301` for this link may keep it, so send those people a new link.',
      flow: {
        label: 'For links answered with 302 from the start, a later correction reaches a returning visitor on the next click',
        w: 24,
        h: 9,
        nodes: [newcomer, { ...early, tone: 'hot' }, api, redis],
        hops: [
          { from: 'early', to: 'api', label: 'open a new link', note: 'This link was made under the new rule.' },
          { from: 'api', to: 'early', label: '302 first page', kind: 'response', note: 'The browser follows it but does not treat it as fixed.' },
          { from: 'api', to: 'redis', label: 'new target', kind: 'data', note: 'Later you correct this link too.' },
          { from: 'early', to: 'api', label: 'click again', note: 'The browser asks the shop again.' },
          { from: 'api', to: 'early', label: '302 new page', kind: 'response', note: 'The correction arrives on this click.', set: { early: 'good' }, tag: { early: 'right page' } },
        ],
      },
    },
    {
      id: 'permanent-308',
      text: 'Answer with `308`, the newer form of permanent redirect',
      correct: false,
      why: 'A `308` is useful when an address has moved for good and a `POST` must stay a `POST`. It differs from `301` in keeping the method, not in how long it is remembered. Browsers may store it just the same.',
      flow: {
        label: 'With 308 a returning browser still remembers the first target after a correction',
        w: 24,
        h: 9,
        nodes: [newcomer, { ...early, tone: 'hot' }, api, redis],
        hops: [
          { from: 'early', to: 'api', label: 'open a new link', note: 'This link is answered with the newer code.' },
          { from: 'api', to: 'early', label: '308 first page', kind: 'response', note: 'The browser may save this as a lasting answer.' },
          { from: 'api', to: 'redis', label: 'new target', kind: 'data', note: 'Later you correct the link.' },
          { at: 'early', note: 'On the next click the browser uses its saved copy.', tag: { early: 'old page' } },
        ],
      },
    },
  ],
  explainSimply:
    'Tell a friend you have moved for good and they rewrite their address book, then never ask again. Tell them to use this address for now and they check with you before each visit, so they hear about the next move.',
  costs:
    'Every click now comes back to your servers, so they carry more traffic. It cannot reliably recall the `301` answers already stored in browsers.',
  lesson: { track: 'backend', slug: 'methods-status-codes' },
  bottleneck: 'early',
};
