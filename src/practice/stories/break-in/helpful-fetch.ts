import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ben: FlowNode = { id: 'ben', label: 'visitor', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 9.5, y: 1, w: 4.5, h: 2, kind: 'server' };
const inner: FlowNode = { id: 'inner', label: 'internal service', sub: 'private network', x: 18.5, y: 6, w: 4.8, h: 2, kind: 'server' };

export const helpfulFetch: Scenario = {
  id: 'helpful-fetch',
  title: 'A photo from the wrong place',
  situation:
    'Shoppers can add a review photo by pasting a link from any website, and the API downloads it and shows it back. Someone pasted the address of a service on the shop’s private network, and what came back was that service’s private settings.',
  question: 'How do you make the photo import safe?',
  problem: {
    label: 'A visitor pastes an internal address, the API fetches it and hands back private data',
    w: 24,
    h: 9,
    nodes: [ben, api, inner],
    hops: [
      { from: 'ben', to: 'api', label: 'photo link', note: 'The link points at a machine the visitor cannot reach himself.' },
      { from: 'api', to: 'inner', label: 'fetch', note: 'The API sits on the private network, so it can reach it.' },
      { from: 'inner', to: 'api', label: 'settings', kind: 'data', note: 'The service answers, because the caller looks like one of its own.', set: { inner: 'hot' }, tag: { inner: 'exposed' } },
      { from: 'api', to: 'ben', label: 'private data', kind: 'error', note: 'The API shows the visitor what it downloaded.' },
    ],
  },
  options: [
    {
      id: 'image-ending',
      text: 'Accept only links that end in `.jpg`, `.jpeg` or `.png`',
      correct: false,
      why: 'Checking the file type is useful, and you should also check that what arrives really is an image. The end of a link says nothing about which machine it points to. Extra text such as `?x=.jpg` satisfies the rule on almost any address.',
      flow: {
        label: 'An internal address with a fake picture ending passes the check and is fetched',
        w: 24,
        h: 9,
        nodes: [ben, api, { ...inner, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'link ending .jpg', note: 'The same internal address, with a picture ending added.' },
          { at: 'api', note: 'The ending looks right.', tag: { api: 'passes' } },
          { from: 'api', to: 'inner', label: 'fetch', note: 'The request still goes to the internal machine.', set: { inner: 'hot' }, tag: { inner: 'still reached' } },
          { from: 'inner', to: 'api', label: 'settings', kind: 'data', note: 'Private data comes back as before.' },
        ],
      },
    },
    {
      id: 'public-only',
      text: 'Connect only if the link leads to a public address',
      correct: true,
      why: 'Check the IP address the connection really uses, not just the text of the link, since a public name can point to a private address. Do not follow redirects, and limit the size and time of a download. Also block the importer from internal ranges in the network, so one code bug is not enough.',
      flow: {
        label: 'The API checks the real address, refuses the internal one and still fetches public photos',
        w: 24,
        h: 9,
        nodes: [ben, api, { ...inner, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'photo link', note: 'The internal address is tried again.' },
          { at: 'api', note: 'The address to connect to is private, so no connection is made.', tag: { api: 'not public', inner: 'not reached' }, set: { inner: 'good' } },
          { from: 'api', to: 'ben', label: '422', kind: 'error', note: 'The visitor learns only that this link is not allowed.' },
          { from: 'ben', to: 'api', label: 'public link', note: 'A photo from an ordinary website still downloads.' },
        ],
      },
    },
    {
      id: 'link-limit',
      text: 'Let each signed-in shopper add at most five links an hour',
      correct: false,
      why: 'A limit is sensible, since downloads cost you time and bandwidth and can be abused to hammer other sites. It does not decide where the API may connect. One request was enough to get the settings.',
      flow: {
        label: 'The first link is within the limit and still reaches the internal service',
        w: 24,
        h: 9,
        nodes: [ben, api, { ...inner, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'first link', note: 'Well within five an hour.', tag: { api: '1 of 5' } },
          { from: 'api', to: 'inner', label: 'fetch', note: 'Nothing looks at where the link goes.', set: { inner: 'hot' }, tag: { inner: 'still reached' } },
          { from: 'inner', to: 'api', label: 'settings', kind: 'data', note: 'The service answers.' },
          { from: 'api', to: 'ben', label: 'private data', kind: 'error', note: 'Four tries are left over.' },
        ],
      },
    },
  ],
  explainSimply:
    'You ask an office messenger to pick up a picture from any address you like, and he has a pass to the back rooms. Ask for the address of the filing room and he brings you files. He must check where the door really leads, and go only to places the public could walk into.',
  costs:
    'The fix does not take back what already leaked, so change any secrets that were in those settings. The check is fiddly to get right and needs tests of its own. Any honest need to fetch from an internal machine now needs a separate, explicit route.',
  lesson: { track: 'backend', slug: 'web-vulnerabilities' },
  bottleneck: 'inner',
};
