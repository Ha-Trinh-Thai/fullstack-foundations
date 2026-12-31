import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const other: FlowNode = { id: 'other', label: 'prize-draw site', x: 0.3, y: 0.8, w: 4.8, h: 2, kind: 'external' };
const ana: FlowNode = { id: 'ana', label: 'Ana’s browser', x: 0.3, y: 5.5, w: 4.8, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 18.5, y: 5.5, w: 4.5, h: 2, kind: 'server' };

export const foreignForm: Scenario = {
  id: 'foreign-form',
  title: 'The address that changed itself',
  situation:
    'A shopper’s delivery address changed while she was on a prize-draw site, which had quietly posted a form to the shop. A partner site now shows the shop’s checkout inside its own page, so the session cookie had to change from `SameSite=Lax` to `SameSite=None` and must stay that way. The address route takes an ordinary form post, and it already uses POST only.',
  question: 'How do you stop other sites from making changes in a shopper’s name?',
  problem: {
    label: 'Another site posts a form to the shop, the browser adds the session cookie and the address is changed',
    w: 24,
    h: 9,
    nodes: [other, ana, api],
    hops: [
      { from: 'other', to: 'ana', label: 'hidden form', kind: 'response', note: 'Ana only opens the page. A script on it submits a form aimed at the shop.' },
      { from: 'ana', to: 'api', label: 'POST + cookie', note: 'Her browser attaches the shop’s cookie by itself, although another site started the request.' },
      { at: 'api', note: 'The cookie is valid, so the API believes Ana asked for this.', set: { api: 'hot' }, tag: { api: 'trusts cookie' } },
      { from: 'api', to: 'ana', label: 'address changed', kind: 'error', note: 'The next parcel would go to a stranger.' },
    ],
  },
  options: [
    {
      id: 'csrf-token',
      text: 'Require a secret token that only the shop’s pages can read',
      correct: true,
      why: 'The API gives its own page a secret tied to the session and refuses any change that does not send it back. Another site can send the cookie along but cannot read the token. Use your framework’s version, on every route that changes data, and never change data on a GET. A script injected into your own page could still read it.',
      flow: {
        label: 'The forged form has the cookie but no token and is refused, while the shop’s page sends both',
        w: 24,
        h: 9,
        nodes: [other, ana, { ...api, tone: 'hot' }],
        hops: [
          { from: 'other', to: 'ana', label: 'hidden form', kind: 'response', note: 'The same page tries again.' },
          { from: 'ana', to: 'api', label: 'cookie, no token', note: 'The cookie goes along as before. The other site has no way to learn the token.' },
          { from: 'api', to: 'ana', label: '403', kind: 'error', note: 'Without the token nothing is changed.', tag: { api: 'no token' } },
          { from: 'ana', to: 'api', label: 'cookie + token', note: 'The shop’s own page, even inside the partner’s frame, can read the token and send it.' },
          { from: 'api', to: 'ana', label: 'saved', kind: 'response', note: 'Real changes still work.', set: { api: 'good' }, tag: { api: 'checks token' } },
        ],
      },
    },
    {
      id: 'cors-only',
      text: 'Allow only the shop’s own address in the CORS settings',
      correct: false,
      why: 'A tight CORS list is right: it controls which other sites’ scripts may read your replies. A plain form post is sent without asking first, and CORS does not stop the server from acting on it. The other site never needs to read the answer.',
      flow: {
        label: 'CORS hides the reply from the other site, but the form post has already changed the address',
        w: 24,
        h: 9,
        nodes: [other, ana, { ...api, tone: 'hot' }],
        hops: [
          { from: 'other', to: 'ana', label: 'hidden form', kind: 'response', note: 'The page submits the form as before.' },
          { from: 'ana', to: 'api', label: 'POST + cookie', note: 'A form post needs no permission check before it is sent.' },
          { at: 'api', note: 'The API runs the change. CORS only affects what a page may read afterwards.', set: { api: 'hot' }, tag: { api: 'still changed' } },
          { from: 'api', to: 'ana', label: 'address changed', kind: 'error', note: 'The write happened all the same.' },
        ],
      },
    },
    {
      id: 'short-session',
      text: 'Log shoppers out after 15 minutes without a click',
      correct: false,
      why: 'A short idle timeout helps when someone leaves a shared computer signed in. Here the shopper only has to be signed in when she opens the other page, which is often minutes after shopping. Inside that window the attack works exactly as before.',
      flow: {
        label: 'Ana visits the other site within 15 minutes of shopping and the change still goes through',
        w: 24,
        h: 9,
        nodes: [other, ana, { ...api, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'shopping', note: 'Ana is active, so her session stays alive.', tag: { api: '15 min limit' } },
          { from: 'other', to: 'ana', label: 'hidden form', kind: 'response', note: 'A few minutes later she opens the prize draw.' },
          { from: 'ana', to: 'api', label: 'POST + cookie', note: 'The session has not expired yet.', set: { api: 'hot' } },
          { from: 'api', to: 'ana', label: 'address changed', kind: 'error', note: 'The timeout never had a chance to act.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shop accepts any order slip stamped with your membership card, and your card gets stamped on whatever anyone slides under it. So the clerk also asks for a word that was told only to you at the counter. A stranger can get your stamp onto a slip, but cannot write the word.',
  costs:
    'Every form and request that changes data must now carry the token, including ones added later. Pages left open past the session’s end fail and need a friendly retry.',
  lesson: { track: 'backend', slug: 'sessions-tokens' },
  bottleneck: 'api',
};
