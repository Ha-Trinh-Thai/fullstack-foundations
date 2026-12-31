import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const script: FlowNode = { id: 'script', label: 'script', sub: 'shop.example', x: 6.2, y: 3, w: 3.8, h: 2, kind: 'client' };
const check: FlowNode = { id: 'check', label: 'browser', sub: 'guards the answer', x: 12.8, y: 3, w: 4, h: 2 };
const api: FlowNode = { id: 'api', label: 'API', sub: 'api.example', x: 19.8, y: 3, w: 3.8, h: 2, kind: 'server' };

export const blockedApi: Scenario = {
  id: 'blocked-api',
  title: 'The delivery options never show',
  situation:
    'The checkout page at https://shop.example now reads delivery options from https://api.example, a public list that needs no login. The list stays empty and the browser console reports a CORS error. The API log shows the request arriving and being answered with 200.',
  question: 'How do you let the page read the answer?',
  problem: {
    label: 'The API answers the request, but the browser does not let the page from another origin read it',
    w: 24,
    h: 8,
    nodes: [shopper, script, check, api],
    hops: [
      { from: 'script', to: 'check', label: 'fetch options', note: 'The page asks for data from a different origin.', tag: { shop: 'at checkout' } },
      { from: 'check', to: 'api', label: 'GET', note: 'The browser sends the request and says which page is asking.' },
      { from: 'api', to: 'check', label: '200, options', kind: 'response', note: 'The API does its job and answers.', tag: { api: 'sent 200' } },
      { from: 'check', to: 'script', label: 'TypeError', kind: 'error', note: 'Nothing in the answer says this page may read it, so the browser withholds it.', set: { script: 'hot' }, tag: { script: 'no data' } },
      { from: 'script', to: 'shop', label: 'empty list', kind: 'error', note: 'The shopper cannot choose a delivery option.', tag: { shop: 'cannot order' } },
    ],
  },
  options: [
    {
      id: 'request-header',
      text: 'Add `Access-Control-Allow-Origin` to the page’s request',
      correct: false,
      why: 'You do add headers to a request for things the server reads, such as a content type. Permission to read is the server’s to give, so this header only counts on the answer. On a request it also makes the browser ask permission first, which this API does not give, so the GET is not even sent.',
      flow: {
        label: 'The extra request header triggers a permission check that the API does not pass, so the GET is never sent',
        w: 24,
        h: 8,
        nodes: [shopper, { ...script, tone: 'hot' }, check, api],
        hops: [
          { from: 'script', to: 'check', label: 'fetch + header', note: 'The page puts the allow header on its own request.' },
          { from: 'check', to: 'api', label: 'OPTIONS', note: 'An unusual header makes the browser ask first whether it may send it.' },
          { from: 'api', to: 'check', label: 'no permission', kind: 'error', note: 'The API’s answer grants nothing to this page.' },
          { from: 'check', to: 'script', label: 'TypeError', kind: 'error', note: 'The browser stops here, so things are no better than before.', tag: { script: 'no data' } },
        ],
      },
    },
    {
      id: 'no-cors',
      text: 'Set the fetch to `no-cors` mode',
      correct: false,
      why: '`no-cors` lets a page send a request when it has no need to read the answer. Here the page needs the list. The browser hands back a sealed answer with status 0 and an empty body, so the CORS error goes away but the list stays empty.',
      flow: {
        label: 'In no-cors mode the request is sent, but the script gets an answer it cannot read',
        w: 24,
        h: 8,
        nodes: [shopper, { ...script, tone: 'hot' }, check, api],
        hops: [
          { from: 'script', to: 'check', label: 'fetch, no-cors', note: 'The page says it can live without reading the answer.' },
          { from: 'check', to: 'api', label: 'GET', note: 'The request is sent and the API answers as usual.' },
          { from: 'api', to: 'check', label: '200, options', kind: 'response', note: 'The options reach the browser.' },
          { from: 'check', to: 'script', label: 'sealed, status 0', kind: 'error', note: 'The script receives an empty shell. It cannot see the status or the body.', tag: { script: 'no data' } },
        ],
      },
    },
    {
      id: 'allow-origin',
      text: 'Make the API allow the shop’s origin in its answer',
      correct: true,
      why: 'The API adds `Access-Control-Allow-Origin: https://shop.example` to its answer, for instance with a small piece of Express middleware. If it picks the origin per request, it should also send `Vary: Origin` so caches do not mix up the answers. The browser sees its own page named and hands the data over. Serving both from one origin through a proxy would also work.',
      flow: {
        label: 'The API names the shop’s origin in its answer, so the browser passes the data to the script',
        w: 24,
        h: 8,
        nodes: [shopper, { ...script, tone: 'hot' }, check, api],
        hops: [
          { from: 'script', to: 'check', label: 'fetch options', note: 'The page makes the same request as before.' },
          { from: 'check', to: 'api', label: 'GET', note: 'The browser again says the page is from https://shop.example.' },
          { from: 'api', to: 'check', label: '200 + allow', kind: 'response', note: 'This time the answer says that the shop may read it.', tag: { api: 'allows shop' } },
          { from: 'check', to: 'script', label: 'options', kind: 'response', note: 'The names match, so the browser passes the answer on.', set: { script: 'good' }, tag: { script: 'has data' } },
          { from: 'script', to: 'shop', label: 'delivery list', kind: 'response', note: 'The shopper can pick an option and finish the order.', tag: { shop: 'can order' } },
        ],
      },
    },
  ],
  explainSimply:
    'A receptionist holds a parcel from another company and will hand it over only if the sender wrote your name on it. Writing your own name on your order form does not count. The sender has to put it on the parcel.',
  costs:
    'The API now keeps a list of allowed origins, including test sites, and may need to answer permission checks for other requests. This is not a login check: tools outside a browser ignore it, so private data still needs real authentication.',
  lesson: { track: 'frontend', slug: 'fetch-cors' },
  bottleneck: 'script',
};
