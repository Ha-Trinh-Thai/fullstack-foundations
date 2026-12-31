import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff laptop', x: 0.3, y: 1, w: 4.5, h: 2, kind: 'client' };
const desk: FlowNode = { id: 'desk', label: 'order desk', x: 18.5, y: 1, w: 4.5, h: 2, kind: 'server' };
const spy: FlowNode = { id: 'spy', label: 'same Wi-Fi', x: 9.5, y: 6, w: 4.5, h: 2, kind: 'external' };

export const cafeWifi: Scenario = {
  id: 'cafe-wifi',
  title: 'Coffee and a stranger',
  situation:
    'A colleague checked the order desk, an older app with its own login, from a café’s Wi-Fi, and minutes later someone else was using her session. She had typed `desk.shop.example` without `https://`, and the desk answered over plain HTTP with a working page. Her browser sent the session cookie with that request, because the cookie lacks the `Secure` flag.',
  question: 'What do you change on the order desk?',
  problem: {
    label: 'A plain request carries the session cookie across the café Wi-Fi, where it is read and reused',
    w: 24,
    h: 9,
    nodes: [staff, desk, spy],
    hops: [
      { from: 'staff', to: 'desk', label: 'http + cookie', note: 'The request travels unencrypted.' },
      { from: 'staff', to: 'spy', label: 'overheard', kind: 'error', note: 'Someone on the same network can read every byte of it.', tag: { spy: 'has cookie' } },
      { from: 'spy', to: 'desk', label: 'her cookie', kind: 'error', note: 'The desk cannot tell the copy from the real colleague.', set: { desk: 'hot' }, tag: { desk: 'session stolen' } },
    ],
  },
  options: [
    {
      id: 'browser-hash',
      text: 'Hash the password in the browser before it is sent',
      correct: false,
      why: 'It can keep the typed password itself off the wire, but HTTPS does that properly, and the hash simply becomes the thing to steal. Here no password was sent at all. The session cookie was read, and it works without the password.',
      flow: {
        label: 'The password is hashed, but the cookie is still sent in the clear and reused',
        w: 24,
        h: 9,
        nodes: [staff, { ...desk, tone: 'hot' }, spy],
        hops: [
          { from: 'staff', to: 'desk', label: 'http + cookie', note: 'She is already signed in, so only the cookie goes.' },
          { from: 'staff', to: 'spy', label: 'overheard', kind: 'error', note: 'The cookie is as readable as before.', tag: { spy: 'has cookie' } },
          { from: 'spy', to: 'desk', label: 'her cookie', kind: 'error', note: 'Hashing at login never touches this.', set: { desk: 'hot' }, tag: { desk: 'still stolen' } },
        ],
      },
    },
    {
      id: 'https-always',
      text: 'Redirect to HTTPS and tell browsers to stay on it',
      correct: true,
      why: 'Answer port 80 with a redirect, and send `Strict-Transport-Security` on HTTPS replies, so a browser that has seen it goes straight to HTTPS. Mark the cookie `Secure` as well, so it never travels over plain HTTP, and end current desk sessions. A browser’s very first plain request can still be tampered with unless the domain is preloaded.',
      flow: {
        label: 'After one HTTPS visit the browser uses only HTTPS, so the listener sees only scrambled bytes',
        w: 24,
        h: 9,
        nodes: [staff, { ...desk, tone: 'hot' }, spy],
        hops: [
          { from: 'desk', to: 'staff', label: 'stay on HTTPS', kind: 'response', note: 'An earlier HTTPS reply carried the rule, and a new `Secure` cookie.', tag: { staff: 'remembers' } },
          { from: 'staff', to: 'desk', label: 'https', note: 'At the café she types the bare address, and the browser switches to HTTPS before sending anything.' },
          { from: 'staff', to: 'spy', label: 'scrambled', kind: 'data', note: 'The listener sees which host she talks to, but not the cookie.', set: { desk: 'good' }, tag: { spy: 'noise', desk: 'encrypted' } },
        ],
      },
    },
    {
      id: 'idle-logout',
      text: 'Log staff out of the desk after 15 quiet minutes',
      correct: false,
      why: 'An idle timeout is good for a desk that handles customers’ addresses, for example when a laptop is left open. The copied cookie was used within minutes, and each use can keep the session awake. It is still sent in the clear.',
      flow: {
        label: 'The stolen cookie is used well within 15 minutes',
        w: 24,
        h: 9,
        nodes: [staff, { ...desk, tone: 'hot' }, spy],
        hops: [
          { from: 'staff', to: 'spy', label: 'overheard', kind: 'error', note: 'The cookie is read as before.', tag: { spy: 'has cookie' } },
          { from: 'spy', to: 'desk', label: 'her cookie', kind: 'error', note: 'Only a few minutes have passed.', set: { desk: 'hot' }, tag: { desk: 'still stolen' } },
          { from: 'spy', to: 'desk', label: 'keeps clicking', note: 'Activity resets the idle clock.' },
        ],
      },
    },
  ],
  explainSimply:
    'She sent a postcard with her staff pass number on it, and anyone handling the post could copy it. The fix is to tell her to use sealed envelopes only, and to have her remember that for every later letter.',
  costs:
    'The certificate must be kept renewed, since a browser that remembers the rule will not let anyone click past a certificate error. The rule is also hard to take back before it expires.',
  lesson: { track: 'backend', slug: 'https-tls' },
  bottleneck: 'desk',
};
