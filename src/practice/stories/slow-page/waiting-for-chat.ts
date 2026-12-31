import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'on a phone', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const page: FlowNode = { id: 'page', label: 'browser', sub: 'reads the HTML', x: 9.5, y: 3, w: 4.4, h: 2, kind: 'client' };
const shopServer: FlowNode = { id: 'site', label: 'our server', sub: 'HTML and CSS', x: 19, y: 0.8, w: 4.4, h: 2, kind: 'server' };
const chat: FlowNode = { id: 'chat', label: 'chat company', sub: 'chat.js', x: 19, y: 6, w: 4.4, h: 2, kind: 'external' };

export const waitingForChat: Scenario = {
  id: 'waiting-for-chat',
  title: 'Three seconds of nothing',
  situation:
    'The delivery information page stays white for about 3 seconds, although its HTML arrives after 0.2 seconds and its stylesheet after 0.4. In the `head` is a plain `<script src>` tag for a chat box, served by the chat company, and that file takes until 2.9 seconds to arrive. The script waits for the `DOMContentLoaded` event, then adds a chat button to the page’s footer, and it does not use `document.write`.',
  question: 'What do you change so shoppers can start reading sooner?',
  problem: {
    label: 'The browser stops reading the page at the chat script and waits for another company’s server',
    w: 24,
    h: 9,
    nodes: [shopper, page, shopServer, chat],
    hops: [
      { from: 'site', to: 'page', label: 'HTML', kind: 'data', note: 'The page’s HTML arrives after 0.2 seconds and the browser starts reading it.', tag: { shop: 'white screen' } },
      { from: 'page', to: 'chat', label: 'GET chat.js', note: 'In the `head` it meets the chat script and stops reading until that file has arrived and run.', set: { page: 'hot' }, tag: { page: 'stopped' } },
      { from: 'site', to: 'page', label: 'CSS', kind: 'data', note: 'The styles are here at 0.4 seconds, but the text of the page has not been read yet.' },
      { from: 'chat', to: 'page', label: 'chat.js', kind: 'response', note: 'The file lands at 2.9 seconds. Only then does reading go on.', tag: { page: 'reads on' } },
      { from: 'page', to: 'shop', label: 'page appears', kind: 'response', note: 'The shopper sees the first words after about 3 seconds.', tag: { shop: 'waited 3 s' } },
    ],
  },
  options: [
    {
      id: 'closer-server',
      text: 'Move our own server closer to shoppers',
      correct: false,
      why: 'A closer server, or a CDN, shortens every request to your own site and helps far-away visitors. Here your HTML and CSS are both in by 0.4 seconds. The wait is for the chat company’s file, which your server does not send.',
      flow: {
        label: 'Our files arrive a little sooner, but the browser still waits for the chat company',
        w: 24,
        h: 9,
        nodes: [shopper, { ...page, tone: 'hot' }, shopServer, chat],
        hops: [
          { from: 'site', to: 'page', label: 'HTML, sooner', kind: 'data', note: 'The HTML now arrives a fraction of a second earlier.', tag: { shop: 'white screen' } },
          { from: 'page', to: 'chat', label: 'GET chat.js', note: 'The browser stops at the same tag as before.', tag: { page: 'stopped' } },
          { from: 'chat', to: 'page', label: 'chat.js', kind: 'response', note: 'The chat company’s server is no faster than it was.' },
          { from: 'page', to: 'shop', label: 'page appears', kind: 'response', note: 'The shopper still waits nearly 3 seconds.', tag: { shop: 'waited 3 s' } },
        ],
      },
    },
    {
      id: 'smaller-html',
      text: 'Make the page’s own HTML file smaller',
      correct: false,
      why: 'Less HTML means less to download and read, which matters for very large pages on slow networks. This HTML is already here after 0.2 seconds. Shrinking it cannot shorten a wait for a different file.',
      flow: {
        label: 'A smaller HTML file still contains the chat script, so reading stops at the same place',
        w: 24,
        h: 9,
        nodes: [shopper, { ...page, tone: 'hot' }, shopServer, chat],
        hops: [
          { from: 'site', to: 'page', label: 'small HTML', kind: 'data', note: 'The HTML is leaner and arrives slightly sooner.', tag: { shop: 'white screen' } },
          { from: 'page', to: 'chat', label: 'GET chat.js', note: 'The same tag sits in the `head`, so the browser stops there.', tag: { page: 'stopped' } },
          { from: 'chat', to: 'page', label: 'chat.js', kind: 'response', note: 'The file takes as long as it did.' },
          { from: 'page', to: 'shop', label: 'page appears', kind: 'response', note: 'The wait is still about 3 seconds.', tag: { shop: 'waited 3 s' } },
        ],
      },
    },
    {
      id: 'defer-chat',
      text: 'Add `defer` to the chat script’s tag',
      correct: true,
      why: 'With `defer` the file downloads while the browser keeps reading, and runs after the whole document is read but before `DOMContentLoaded`, so the script still gets its event. The page can appear as soon as the stylesheet is in, at about 0.4 seconds. The chat button itself is no quicker: it still turns up around 3 seconds. `async` would also free the reading, but this file would land after that event had fired, and the button would never appear.',
      flow: {
        label: 'The browser reads the whole page while the chat script downloads, then runs it afterwards',
        w: 24,
        h: 9,
        nodes: [shopper, { ...page, tone: 'hot' }, shopServer, chat],
        hops: [
          { from: 'site', to: 'page', label: 'HTML', kind: 'data', note: 'The HTML arrives at 0.2 seconds, as before.', tag: { shop: 'white screen' } },
          { from: 'page', to: 'chat', label: 'GET chat.js', note: 'The download starts, and the browser carries on reading.', tag: { page: 'reads on' } },
          { from: 'site', to: 'page', label: 'CSS', kind: 'data', note: 'The styles arrive at 0.4 seconds. Nothing else holds back the first drawing.' },
          { from: 'page', to: 'shop', label: 'page appears', kind: 'response', note: 'The shopper is already reading about delivery.', set: { page: 'good' }, tag: { shop: 'reading', page: 'drawn' } },
          { from: 'chat', to: 'page', label: 'chat.js', kind: 'response', note: 'The script arrives later and adds the chat button to a page that is already visible.', tag: { page: 'chat ready' } },
        ],
      },
    },
  ],
  explainSimply:
    'Someone reading you a letter stops at the first page to wait for a leaflet that is coming by post. Ask them to finish the letter and look at the leaflet when it arrives. You hear the news at once, and the leaflet is no faster.',
  costs:
    'The chat box appears after the page, and any code that expects it earlier will fail. A deferred script also holds back the `DOMContentLoaded` event until it has run, so code waiting for that event still waits for the chat company.',
  lesson: { track: 'frontend', slug: 'critical-rendering-path' },
  bottleneck: 'page',
};
