import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const phone: FlowNode = { id: 'phone', label: 'phone app', sub: 'old version', x: 0.3, y: 1, w: 3.5, kind: 'client' };
const web: FlowNode = { id: 'web', label: 'web shop', sub: 'updated', x: 0.3, y: 6.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 12, y: 3.5, kind: 'server' };

export const oldPhones: Scenario = {
  id: 'old-phones',
  title: 'The phones that started crashing',
  situation:
    'Since this morning’s release the phone app crashes when it opens an order. The release renamed `total`, in dollars, to `totalCents` and updated the web shop to match, while the fixed phone app, which reads only `totalCents`, is still waiting for app store review. Many people install updates weeks later, or never.',
  question: 'How do you stop the crashes today without breaking anything else?',
  problem: {
    label: 'The API no longer sends the field the phone app reads, so the phone app crashes',
    w: 24,
    h: 10,
    nodes: [phone, web, api],
    hops: [
      { from: 'web', to: 'api', label: 'GET order', note: 'The updated web shop asks for an order.' },
      { from: 'api', to: 'web', label: 'totalCents 1600', kind: 'response', note: 'It reads the new name and shows $16.' },
      { from: 'phone', to: 'api', label: 'GET order', note: 'The phone app asks for the same order.' },
      { from: 'api', to: 'phone', label: 'totalCents 1600', kind: 'response', note: 'The app still looks for `total`, which is not there.' },
      { at: 'phone', note: 'It tries to format a number that does not exist, and crashes.', set: { phone: 'down', api: 'hot' }, tag: { phone: 'crash' } },
    ],
  },
  options: [
    {
      id: 'email-update',
      text: 'Email every customer to update the phone app today',
      correct: false,
      why: 'Telling users to update helps the move to a new version along. Today there is nothing to install, because the fixed app is still in review. Even once it is out, some people will not install it.',
      flow: {
        label: 'Customers are asked to update, but no update is available yet, so the app still crashes',
        w: 24,
        h: 10,
        nodes: [{ ...phone, tone: 'down' }, web, { ...api, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'An email goes out asking everyone to update.', tag: { api: 'email sent' } },
          { at: 'phone', note: 'The app store has no new version to offer yet.', tag: { phone: 'no update' } },
          { from: 'phone', to: 'api', label: 'GET order', note: 'People keep using the app they have.' },
          { from: 'api', to: 'phone', label: 'totalCents 1600', kind: 'response', note: 'The reply has not changed, so it still crashes.', tag: { phone: 'crash' } },
        ],
      },
    },
    {
      id: 'undo-rename',
      text: 'Undo the rename and keep the old name for good',
      correct: false,
      why: 'Rolling back is often the quickest way out of a bad release. Putting the old name back in the API alone breaks the web shop, which now reads `totalCents`. Rolling the web shop back too would stop today’s crashes, but the phone app in review reads only `totalCents`, so it would break as soon as people install it.',
      flow: {
        label: 'With only the old name back, the phone app works and the updated web shop breaks',
        w: 24,
        h: 10,
        nodes: [{ ...phone, tone: 'down' }, web, { ...api, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The API sends `total` again and drops `totalCents`.', tag: { api: 'rolled back' } },
          { from: 'phone', to: 'api', label: 'GET order', note: 'The phone app asks.' },
          { from: 'api', to: 'phone', label: 'total 16', kind: 'response', note: 'The phone app works again.', set: { phone: 'good' } },
          { from: 'web', to: 'api', label: 'GET order', note: 'The web shop asks, still expecting the new name.' },
          { from: 'api', to: 'web', label: 'total 16', kind: 'response', note: 'Its field is missing now.', set: { web: 'down' }, tag: { web: 'broken' } },
        ],
      },
    },
    {
      id: 'both-fields',
      text: 'Send the old field again, beside the new one',
      correct: true,
      why: 'Old apps read `total` in dollars and ignore what they do not know, while the web shop reads `totalCents`. Adding a field is safe if clients ignore unknown ones. Mark `total` as deprecated, watch who still uses it, and remove it only when that is nearly nobody.',
      flow: {
        label: 'The reply carries both fields, so the phone app and the web shop each find theirs',
        w: 24,
        h: 10,
        nodes: [{ ...phone, tone: 'down' }, web, { ...api, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'Each order now carries `total: 16` and `totalCents: 1600`.', set: { api: 'good' }, tag: { api: 'both sent' } },
          { from: 'phone', to: 'api', label: 'GET order', note: 'The phone app asks, unchanged.' },
          { from: 'api', to: 'phone', label: 'total 16 + cents', kind: 'response', note: 'It finds the name it knows and ignores the other.', set: { phone: 'good' }, tag: { phone: 'works' } },
          { from: 'web', to: 'api', label: 'GET order', note: 'The web shop asks too.' },
          { from: 'api', to: 'web', label: 'total 16 + cents', kind: 'response', note: 'It reads cents, as before.' },
        ],
      },
    },
  ],
  explainSimply:
    'A street gets a new name, but the old letters are still on their way. So you put up the new sign and leave the old one beside it until nobody writes the old address any more.',
  costs:
    'The reply carries the same amount twice, and both must stay correct. You need to track which app versions are still in use before you can ever remove the old one.',
  lesson: { track: 'backend', slug: 'api-versioning' },
  bottleneck: 'api',
};
