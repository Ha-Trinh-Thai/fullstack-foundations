import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'on a phone', x: 0.3, y: 4, w: 3.4, h: 2, kind: 'client' };
const main: FlowNode = { id: 'main', label: 'main thread', sub: 'runs the script', x: 9, y: 4, w: 4.4, h: 2, kind: 'client' };
const net: FlowNode = { id: 'net', label: 'network', sub: 'the shop’s files', x: 19, y: 1, w: 4.4, h: 2 };
const api: FlowNode = { id: 'api', label: 'API', sub: 'answers in 80 ms', x: 19, y: 7, w: 4.4, h: 2, kind: 'server' };

export const hugeScript: Scenario = {
  id: 'huge-script',
  title: 'The home page stays white',
  situation:
    'On a mid-range phone the home page shows nothing for about 6 seconds. It loads one 900 KB JavaScript file, of which the home page needs 250 KB; the rest is checkout, admin screens and a charting library. The API answers in 80 ms.',
  question: 'Shoppers are leaving before they see a product. What do you do first?',
  problem: {
    label: 'A phone downloads and runs one 900 KB script before the home page can show anything, while the API is quick',
    w: 24,
    h: 10,
    nodes: [shopper, main, net, api],
    hops: [
      { from: 'shop', to: 'main', label: 'open the shop', note: 'A shopper taps the link and waits to see products.', tag: { shop: 'white screen' } },
      { from: 'net', to: 'main', label: 'app.js 900 KB', kind: 'data', note: 'One file holds every page. On this phone the download takes about 3 seconds.' },
      { at: 'main', note: 'The phone must then read and run that code, which takes about 3 more seconds. Nothing appears meanwhile.', set: { main: 'hot' }, tag: { main: '900 KB to run' } },
      { from: 'main', to: 'api', label: 'GET /products', note: 'Only now does the page ask for products. The answer takes 80 ms.' },
      { from: 'main', to: 'shop', label: 'products, at last', kind: 'response', note: 'About 6 seconds have passed. Many shoppers have already left.', tag: { shop: 'waited 6 s' } },
    ],
  },
  options: [
    {
      id: 'api-servers',
      text: 'Add more API servers',
      correct: false,
      why: 'More servers help when the API is slow or out of capacity. Here it answers in 80 ms, and the phone does not even ask until the script has run. The 6 seconds are spent downloading and running code.',
      flow: {
        label: 'A second API server is added, but the phone still downloads and runs 900 KB before it calls either one',
        w: 24,
        h: 10,
        nodes: [shopper, { ...main, tone: 'hot' }, net, api, { id: 'api2', label: 'API server 2', x: 9, y: 7.5, w: 4.4, h: 2, kind: 'server' }],
        hops: [
          { at: 'api2', note: 'A second API server starts up. It waits for requests like the first one.', tag: { api2: 'ready' } },
          { from: 'net', to: 'main', label: 'app.js 900 KB', kind: 'data', note: 'The phone still gets the same big file.', tag: { shop: 'white screen' } },
          { at: 'main', note: 'Reading and running it takes as long as before. A server cannot do this work for the phone.', tag: { main: '900 KB to run' } },
          { from: 'main', to: 'api', label: 'GET /products', note: 'The request still takes about 80 ms.' },
          { from: 'main', to: 'shop', label: 'products, at last', kind: 'response', note: 'The shopper has again waited about 6 seconds.', tag: { shop: 'waited 6 s' } },
        ],
      },
    },
    {
      id: 'spinner',
      text: 'Show a spinner straight away, until the page is ready to use',
      correct: false,
      why: 'A spinner written straight into the HTML tells shoppers that something is happening, and that is worth having during a short wait. It does not remove any work. The products still arrive after about 6 seconds.',
      flow: {
        label: 'A spinner appears early, but the phone still downloads and runs 900 KB before any product shows',
        w: 24,
        h: 10,
        nodes: [shopper, { ...main, tone: 'hot' }, net, api],
        hops: [
          { from: 'main', to: 'shop', label: 'spinner', kind: 'response', note: 'The HTML shows a spinner before the script arrives.', tag: { shop: 'sees spinner' } },
          { from: 'net', to: 'main', label: 'app.js 900 KB', kind: 'data', note: 'Behind the spinner, the same file is still downloading.' },
          { at: 'main', note: 'The phone still has all of it to read and run.', tag: { main: '900 KB to run' } },
          { from: 'main', to: 'api', label: 'GET /products', note: 'The products are requested as late as before.' },
          { from: 'main', to: 'shop', label: 'products, at last', kind: 'response', note: 'The wait is still about 6 seconds, now with something spinning.', tag: { shop: 'waited 6 s' } },
        ],
      },
    },
    {
      id: 'split-code',
      text: 'Load each page’s code only when it is needed',
      correct: true,
      why: 'The home page now downloads and runs 250 KB instead of 900 KB, so products show in about 2 seconds on this phone. In code, the router uses `import()` for checkout and admin, and the bundler puts each in its own file. The other pages are not free: their code arrives when someone opens them.',
      flow: {
        label: 'The phone downloads only the 250 KB home code, shows products sooner and fetches checkout code on demand',
        w: 24,
        h: 10,
        nodes: [shopper, { ...main, tone: 'hot' }, net, api],
        hops: [
          { from: 'net', to: 'main', label: 'app.js 250 KB', kind: 'data', note: 'The first file holds only what the home page needs. It downloads in about 1 second.', tag: { shop: 'white screen' } },
          { at: 'main', note: 'Less code to read and run, so the main thread is done in about 1 second.', set: { main: 'good' }, tag: { main: '250 KB to run' } },
          { from: 'main', to: 'api', label: 'GET /products', note: 'The page asks for products much earlier than before.' },
          { from: 'main', to: 'shop', label: 'products', kind: 'response', note: 'The shopper sees the shop after about 2 seconds.', tag: { shop: 'sees products' } },
          { from: 'net', to: 'main', label: 'checkout.js', kind: 'data', note: 'The 200 KB of checkout code is fetched only when someone goes to pay.', tag: { main: 'on demand' } },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine a waiter who will not bring your coffee until the kitchen has cooked every dish on the menu. Making only what you ordered gets it to your table much sooner. The other dishes are cooked when somebody asks.',
  costs:
    'The first visit to checkout or admin now waits for that part to arrive, so each needs a loading state. That download can also fail on a bad connection, and your code has to handle it.',
  lesson: { track: 'frontend', slug: 'lazy-loading' },
  bottleneck: 'main',
};
