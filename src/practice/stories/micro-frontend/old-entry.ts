import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const server: FlowNode = { id: 'server', label: 'cart server', x: 0.5, y: 5, kind: 'server' };
const cdn: FlowNode = { id: 'cdn', label: 'CDN', x: 9, y: 5, kind: 'cache' };
const shop: FlowNode = { id: 'shop', label: 'returning shopper', x: 18.5, y: 5, w: 5, kind: 'client' };
const fresh: FlowNode = { id: 'fresh', label: 'new visitor', x: 18.5, y: 1, w: 5, kind: 'client' };

export const oldEntry: Scenario = {
  id: 'old-entry',
  title: 'Yesterday’s cart',
  situation:
    'The cart team deploys a fix at 10:00, and new visitors get it through the CDN, the network of servers that keeps copies near shoppers. People who visited earlier that morning still run the old cart, and their browsers send no request for `remoteEntry.js`, the small file that lists the cart’s other files. That file keeps one name, which is written into the shell (next release in nine days), and is sent with `max-age=86400`, which is 24 hours.',
  question: 'What do you change so that a cart fix reaches returning shoppers?',
  problem: {
    label: 'New visitors get the fixed cart, while a returning browser uses its stored entry file and asks nobody',
    w: 24,
    h: 8.5,
    nodes: [server, cdn, shop, fresh],
    hops: [
      { from: 'server', to: 'cdn', label: 'deploy 10:00', kind: 'data', note: 'The new cart files go out. Their names carry a hash, a fingerprint of the contents.', tag: { cdn: 'new cart' } },
      { from: 'fresh', to: 'cdn', label: 'remoteEntry.js', note: 'A first-time visitor has no copy, so the browser asks for the file.' },
      { from: 'cdn', to: 'fresh', label: 'new list', kind: 'response', note: 'It lists the new files, and this visitor gets the fix.', set: { fresh: 'good' } },
      { at: 'shop', note: 'A returning browser got this file at 9:00 and may reuse it for 24 hours without asking.', set: { shop: 'hot' }, tag: { shop: 'old cart' } },
    ],
  },
  options: [
    {
      id: 'purge',
      text: 'Clear the CDN’s copies of the cart’s files after every cart deploy',
      correct: false,
      why: 'Clearing helps when the CDN itself is serving an old file. Here new visitors already get the new cart through it. The old copy is inside the shopper’s browser, and clearing the CDN does not touch it.',
      flow: {
        label: 'The CDN is cleared, but the returning browser never asks it for anything',
        w: 24,
        h: 8.5,
        nodes: [server, cdn, { ...shop, tone: 'hot' }, fresh],
        hops: [
          { from: 'server', to: 'cdn', label: 'clear and refill', kind: 'data', note: 'The CDN throws away its copies and takes the new ones.', tag: { cdn: 'cleared' } },
          { from: 'fresh', to: 'cdn', label: 'remoteEntry.js', note: 'New visitors get the new file, as they did before.' },
          { at: 'shop', note: 'The returning browser still trusts its own copy and sends nothing.', tag: { shop: 'old cart' } },
          { at: 'shop', note: 'It stays that way until its 24 hours end.', tag: { shop: 'until tomorrow' } },
        ],
      },
    },
    {
      id: 'rename',
      text: 'Give the entry file a new name, with a version number, on every release',
      correct: false,
      why: 'A new name works for the other files, because the file that lists them can change. The entry file’s name is written into the shell. Until the shell ships again, every browser keeps asking for the old name, so no one gets the new file this way.',
      flow: {
        label: 'The new entry file has a new name that the shell does not know',
        w: 24,
        h: 8.5,
        nodes: [server, cdn, { ...shop, tone: 'hot' }, fresh],
        hops: [
          { from: 'server', to: 'cdn', label: 'entry v2', kind: 'data', note: 'The fix is published under a new file name.', tag: { cdn: 'v1 and v2' } },
          { from: 'fresh', to: 'cdn', label: 'entry v1', note: 'The shell still asks for the old name.' },
          { from: 'cdn', to: 'fresh', label: 'old list', kind: 'error', note: 'Now even new visitors get the old cart.', tag: { fresh: 'old cart' } },
          { at: 'shop', note: 'The returning shopper is no better off.', tag: { shop: 'old cart' } },
        ],
      },
    },
    {
      id: 'revalidate',
      text: 'Have browsers check the cart’s entry file with the server on each visit',
      correct: true,
      why: 'Send the file with `Cache-Control: no-cache`, which means keep a copy, but ask before using it. If the server sends an `ETag` or `Last-Modified` header, an unchanged file costs only a short “not modified” answer, and a changed one is downloaded. Copies already stored under the old rule stay until their 24 hours end, so this protects the next fix more than this one.',
      flow: {
        label: 'With no-cache, a returning browser asks about the entry file and gets the next fix at once',
        w: 24,
        h: 8.5,
        nodes: [server, cdn, { ...shop, tone: 'hot' }, fresh],
        hops: [
          { from: 'server', to: 'cdn', label: 'new rule: no-cache', kind: 'data', note: 'Only the entry file gets the new rule. Hashed files can still be kept for a year.' },
          { at: 'shop', note: 'Old stored copies run out within 24 hours, and the browser then fetches the file with the new rule.', tag: { shop: 'new rule' } },
          { from: 'server', to: 'cdn', label: 'next fix', kind: 'data', note: 'Later the cart team deploys again, and the CDN has the new file.', tag: { cdn: 'newer cart' } },
          { from: 'shop', to: 'cdn', label: 'still current?', note: 'On the next visit the browser asks before it uses its copy.' },
          { from: 'cdn', to: 'shop', label: 'new list', kind: 'response', note: 'The file has changed, so the shopper gets the fix on this visit.', set: { shop: 'good' }, tag: { shop: 'new cart' } },
        ],
      },
    },
  ],
  explainSimply:
    'Someone photographs a café menu and is told the photo is good for a day, so they never look at the board again. Ask them to glance at the board each time instead: if nothing changed, they use the photo.',
  costs:
    'Every visit now sends one small request for the entry file before the cart can start. The CDN must follow the same rule, or be cleared on each deploy.',
  lesson: { track: 'frontend', slug: 'frontend-builds' },
  bottleneck: 'shop',
};
