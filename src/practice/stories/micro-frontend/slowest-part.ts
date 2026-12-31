import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const rest: FlowNode = { id: 'rest', label: 'other parts', sub: 'header, product, cart', x: 0.5, y: 1, w: 5, kind: 'server' };
const tips: FlowNode = { id: 'tips', label: 'tips part', sub: 'search team', x: 0.5, y: 7, w: 5, kind: 'server' };
const server: FlowNode = { id: 'srv', label: 'page server', x: 9.5, y: 4, w: 4.5, kind: 'pattern' };
const shop: FlowNode = { id: 'shop', label: 'shopper’s browser', x: 18.5, y: 4, w: 5, kind: 'client' };

export const slowestPart: Scenario = {
  id: 'slowest-part',
  title: 'Four seconds of white',
  situation:
    'The product page is now put together on a page server, from HTML that each team’s own server returns, all asked at the same moment. The header, product and cart parts answer within 200 ms, but the tips part needs 4 s. The shopper sees nothing for those 4 s, while the page server sits almost idle.',
  question: 'How should the page reach the shopper sooner and still include the tips?',
  problem: {
    label: 'The page server holds back the whole page until the slow tips part has answered',
    w: 24,
    h: 10,
    nodes: [rest, tips, server, shop],
    hops: [
      { from: 'shop', to: 'srv', label: 'get page', note: 'The shopper opens a product.' },
      { from: 'srv', to: ['rest', 'tips'], label: 'your HTML?', note: 'All parts are asked together.' },
      { from: 'rest', to: 'srv', label: '200 ms', kind: 'response', note: 'Most of the page is ready almost at once.', tag: { srv: 'waiting' } },
      { from: 'tips', to: 'srv', label: '4 s', kind: 'response', note: 'The tips arrive much later.' },
      { from: 'srv', to: 'shop', label: 'whole page', kind: 'response', note: 'Only now does anything leave the server.', set: { shop: 'hot' }, tag: { shop: 'white for 4 s' } },
    ],
  },
  options: [
    {
      id: 'bottom',
      text: 'Move the tips to the very bottom of the finished page',
      correct: false,
      why: 'Placing slow or minor content low keeps it out of the way once it is on screen. The server here still sends one finished page. It waits for the tips wherever they are placed.',
      flow: {
        label: 'The tips sit at the bottom, and the whole page is still held back for them',
        w: 24,
        h: 10,
        nodes: [rest, tips, server, { ...shop, tone: 'hot' }],
        hops: [
          { at: 'srv', note: 'The page layout now puts the tips last.', tag: { srv: 'tips last' } },
          { from: 'rest', to: 'srv', label: '200 ms', kind: 'response', note: 'The upper parts are ready early.' },
          { from: 'tips', to: 'srv', label: '4 s', kind: 'response', note: 'The server still waits for the last piece.' },
          { from: 'srv', to: 'shop', label: 'whole page', kind: 'response', note: 'The first byte leaves after 4 s, as before.', tag: { shop: 'white for 4 s' } },
        ],
      },
    },
    {
      id: 'stream',
      text: 'Send the ready HTML first, and the tips when they come',
      correct: true,
      why: 'This is streaming: one response sent in pieces. The shopper gets the header, product and cart at about 200 ms with a placeholder for the tips, and the tips follow at about 4 s with a small script that moves them into place. The tips are no faster, and any proxy or CDN on the way must not hold the pieces back.',
      flow: {
        label: 'The ready parts are sent first, and the tips follow in the same response',
        w: 24,
        h: 10,
        nodes: [rest, tips, server, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'srv', to: ['rest', 'tips'], label: 'your HTML?', note: 'The parts are asked as before.' },
          { from: 'rest', to: 'srv', label: '200 ms', kind: 'response', note: 'The quick parts answer.' },
          { from: 'srv', to: 'shop', label: 'first piece', kind: 'response', note: 'The page server sends what it has, with a gap for the tips.', set: { shop: 'good' }, tag: { shop: 'page shown' } },
          { from: 'tips', to: 'srv', label: '4 s', kind: 'response', note: 'The tips arrive while the shopper is already reading.' },
          { from: 'srv', to: 'shop', label: 'tips', kind: 'data', note: 'They travel on the same connection and fill the gap.' },
        ],
      },
    },
    {
      id: 'more-servers',
      text: 'Run several more copies of the server that builds pages',
      correct: false,
      why: 'More copies help when a server is too busy to take on work. This one is almost idle: it is waiting for another team’s answer. Every copy would wait the same 4 s.',
      flow: {
        label: 'There are more page servers, and each still waits for the tips',
        w: 24,
        h: 10,
        nodes: [rest, tips, server, { ...shop, tone: 'hot' }],
        hops: [
          { at: 'srv', note: 'Three more copies now share the visitors.', tag: { srv: '4 copies' } },
          { from: 'srv', to: ['rest', 'tips'], label: 'your HTML?', note: 'Whichever copy gets the visit asks all the parts.' },
          { from: 'tips', to: 'srv', label: '4 s', kind: 'response', note: 'That copy waits as long as one server did.' },
          { from: 'srv', to: 'shop', label: 'whole page', kind: 'response', note: 'The shopper sees no difference.', tag: { shop: 'white for 4 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'A waiter holds back the whole table’s meal because one dessert takes long. Bring the other dishes now and the dessert when it is ready. The dessert takes just as long, but nobody sits in front of an empty table.',
  costs:
    'The status code is sent with the first piece, so a failure in the tips can no longer become an error page; it needs a fallback inside the page. The late piece can also push content around unless its space is reserved.',
  lesson: { track: 'frontend', slug: 'dp-streaming-islands' },
  bottleneck: 'shop',
};
