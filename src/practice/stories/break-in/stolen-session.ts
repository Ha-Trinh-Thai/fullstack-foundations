import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'bad', label: 'injected script', x: 0.3, y: 1, w: 4.5, h: 2, kind: 'worker' };
const page: FlowNode = { id: 'page', label: 'shop page', x: 9.5, y: 1, w: 4.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 19, y: 1, w: 4.5, h: 2, kind: 'server' };
const thief: FlowNode = { id: 'thief', label: 'attacker', x: 0.3, y: 6.5, w: 4.5, h: 2, kind: 'external' };

export const stolenSession: Scenario = {
  id: 'stolen-session',
  title: 'A login that walked away',
  situation:
    'An injected script was found on a product page, and some shoppers’ accounts were then used from somewhere else. The web app keeps the login token in `localStorage` and adds it to each request. You are removing the script and cancelling the copied logins.',
  question: 'Another script may slip in one day. How should the shop keep logins from now on?',
  problem: {
    label: 'An injected script reads the token from the page’s storage and sends it away for use elsewhere',
    w: 24,
    h: 10,
    nodes: [script, page, api, thief],
    hops: [
      { from: 'api', to: 'page', label: 'token', kind: 'response', note: 'After login, the web app saves the token where its own code can read it.' },
      { from: 'bad', to: 'page', label: 'read token', note: 'Any script on the page can read it too.', set: { page: 'hot' }, tag: { page: 'readable' } },
      { from: 'bad', to: 'thief', label: 'token', kind: 'error', note: 'The script sends a copy away.' },
      { from: 'thief', to: 'api', label: 'use token', kind: 'error', note: 'The API cannot tell the copy from the real shopper.' },
    ],
  },
  options: [
    {
      id: 'other-key',
      text: 'Store the token under a different, unobvious storage key',
      correct: false,
      why: 'A new name helps avoid clashes with other code, not with attackers. A script on the page can list everything in storage and pick out what looks like a token.',
      flow: {
        label: 'The script looks through all of storage and finds the token under its new name',
        w: 24,
        h: 10,
        nodes: [script, { ...page, tone: 'hot' }, api, thief],
        hops: [
          { from: 'api', to: 'page', label: 'token', kind: 'response', note: 'The token is saved under a strange name.', tag: { page: 'new name' } },
          { from: 'bad', to: 'page', label: 'read all keys', note: 'The script does not need to know the name.', set: { page: 'hot' } },
          { from: 'bad', to: 'thief', label: 'token', kind: 'error', note: 'The copy leaves as before.' },
          { from: 'thief', to: 'api', label: 'use token', kind: 'error', note: 'It still works from anywhere.' },
        ],
      },
    },
    {
      id: 'longer-token',
      text: 'Make the token much longer',
      correct: false,
      why: 'Length protects a random token against guessing, which matters if it is short. This one was not guessed; it was read. A longer token is copied just as easily.',
      flow: {
        label: 'A longer token is read and copied just the same',
        w: 24,
        h: 10,
        nodes: [script, { ...page, tone: 'hot' }, api, thief],
        hops: [
          { from: 'api', to: 'page', label: 'long token', kind: 'response', note: 'The token is now far longer.' },
          { from: 'bad', to: 'page', label: 'read token', note: 'Reading a long value is no harder.', set: { page: 'hot' }, tag: { page: 'readable' } },
          { from: 'bad', to: 'thief', label: 'long token', kind: 'error', note: 'The whole thing is copied.' },
          { from: 'thief', to: 'api', label: 'use token', kind: 'error', note: 'The API accepts it.' },
        ],
      },
    },
    {
      id: 'httponly-cookie',
      text: 'Keep the session in an `HttpOnly` cookie that scripts cannot read',
      correct: true,
      why: 'The browser still sends the cookie, but no script can read it, so it cannot be carried off. A script on the page can still act as the shopper and read their data while it runs, so the injection itself must be fixed. Cookies also go along automatically, so add `SameSite=Lax` and check the `Origin` header against cross-site request forgery.',
      flow: {
        label: 'The script cannot read the HttpOnly cookie, though it can still act while it runs on the page',
        w: 24,
        h: 10,
        nodes: [script, { ...page, tone: 'hot' }, api, thief],
        hops: [
          { from: 'api', to: 'page', label: 'HttpOnly cookie', kind: 'response', note: 'The session id is set in a cookie with `HttpOnly`, `Secure` and `SameSite=Lax`.' },
          { from: 'bad', to: 'page', label: 'read cookie', note: 'The browser does not show it to scripts, so the login itself cannot be copied and sent away.' },
          { from: 'page', to: 'api', label: 'script request', kind: 'error', note: 'But a script still running here can send requests as the shopper and read the replies. The injection must still be fixed.' },
          { at: 'api', note: 'For requests from other sites, the API checks `Origin` on anything that changes data.', tag: { api: 'checks Origin' } },
          { at: 'page', note: 'The login can no longer be copied out and used elsewhere.', set: { page: 'good' }, tag: { page: 'not readable' } },
        ],
      },
    },
  ],
  explainSimply:
    'It is like a hotel key chained to your belt. A con artist beside you can still talk you into opening a door and peek inside, but cannot walk off with the key and come back at night.',
  costs:
    'Because the browser attaches cookies by itself, every route that changes data now needs protection against cross-site request forgery. Mobile apps and other API clients still send a token in a header, so you may support both.',
  lesson: { track: 'backend', slug: 'sessions-tokens' },
  bottleneck: 'page',
};
