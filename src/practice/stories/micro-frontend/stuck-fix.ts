import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const team: FlowNode = { id: 'team', label: 'cart team', x: 0.5, y: 4, kind: 'client' };
const reg: FlowNode = { id: 'reg', label: 'package store', x: 8, y: 1, w: 4.5, kind: 'external' };
const shell: FlowNode = { id: 'shell', label: 'shell build', sub: 'every 2nd Thursday', x: 8, y: 7, w: 4.5, kind: 'pattern' };
const shop: FlowNode = { id: 'shop', label: 'shopper’s browser', x: 18.5, y: 7, w: 5, kind: 'client' };

export const stuckFix: Scenario = {
  id: 'stuck-fix',
  title: 'Ten days for a price fix',
  situation:
    'The cart shows a wrong price, and on Monday the cart team fixes it and publishes a new version of its package. Shoppers get the fix ten days later. The shell, the outer page that holds the other teams’ parts, has every part bundled inside it and is built and shipped only every second Thursday.',
  question: 'How should the next cart fix reach shoppers without this wait?',
  problem: {
    label: 'The cart package is ready on Monday, but shoppers get it only when the shell is built ten days later',
    w: 24,
    h: 10,
    nodes: [team, reg, shell, shop],
    hops: [
      { from: 'team', to: 'reg', label: 'publish fix', kind: 'data', note: 'On Monday the fixed cart package is ready.', tag: { reg: 'ready Monday' } },
      { from: 'shell', to: 'shop', label: 'old cart', kind: 'response', note: 'Shoppers still get the cart that was bundled at the last release.', set: { shop: 'hot' }, tag: { shop: 'wrong price' } },
      { from: 'shell', to: 'reg', label: 'install, build', note: 'Ten days later the shell is built again and picks up the new package.', tag: { shell: 'Thursday' } },
      { at: 'shop', note: 'Only after that release can shoppers see the right price.', tag: { shop: '10 days late' } },
    ],
  },
  options: [
    {
      id: 'runtime-load',
      text: 'Load the cart from the cart team’s own server as the page opens',
      correct: true,
      why: 'The shell stops copying the cart into its build and keeps only an address. When the page needs the cart, the browser fetches the current one from the cart team’s server, so a cart release no longer waits for the shell. Module Federation is one tool for this.',
      flow: {
        label: 'The browser gets the shell, then fetches the current cart from the cart team’s own server',
        w: 24,
        h: 10,
        nodes: [team, reg, shell, { ...shop, tone: 'hot' }, { id: 'server', label: 'cart server', x: 18.5, y: 1, w: 5, kind: 'server' }],
        hops: [
          { from: 'team', to: 'server', label: 'deploy fix', kind: 'data', note: 'The cart team releases to its own server, on any day it likes.', tag: { server: 'new cart' } },
          { from: 'shell', to: 'shop', label: 'page, no cart', kind: 'response', note: 'The shell sends the page with the cart’s address, not the cart itself.' },
          { from: 'shop', to: 'server', label: 'load the cart', note: 'As the page opens, the browser asks the cart team for its part.' },
          { from: 'server', to: 'shop', label: 'fixed cart', kind: 'response', note: 'The shopper gets the fix without any shell release.', set: { shop: 'good' }, tag: { shop: 'right price' } },
        ],
      },
    },
    {
      id: 'loose-range',
      text: 'Let the shell accept any newer version of the cart package by itself',
      correct: false,
      why: 'A looser version range such as `^1.4.0` saves the shell team from editing a number for each small fix. But the version is settled by the time the shell is built, not when a shopper opens the page. Nothing is built until the second Thursday, so the fix waits just as long.',
      flow: {
        label: 'The shell accepts newer packages, but it still picks one up only when it is built',
        w: 24,
        h: 10,
        nodes: [team, reg, shell, { ...shop, tone: 'hot' }],
        hops: [
          { at: 'shell', note: 'The shell now allows any newer cart version.', tag: { shell: 'any newer' } },
          { from: 'team', to: 'reg', label: 'publish fix', kind: 'data', note: 'The next fix is published on a Monday.', tag: { reg: 'ready Monday' } },
          { from: 'shell', to: 'shop', label: 'old cart', kind: 'error', note: 'The live page is a finished build. It never looks in the package store.', tag: { shop: 'wrong price' } },
          { from: 'shell', to: 'reg', label: 'build Thursday', note: 'The new version gets in at the next release day, as before.', tag: { shop: '10 days late' } },
        ],
      },
    },
    {
      id: 'auto-publish',
      text: 'Publish a new cart package automatically after every single change',
      correct: false,
      why: 'Automatic publishing helps when making the package is the slow or forgotten step. Here the package was already ready on Monday. It then sat in the package store until the shell was built.',
      flow: {
        label: 'Packages are published automatically, and then wait for the same shell release',
        w: 24,
        h: 10,
        nodes: [team, reg, shell, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'team', to: 'reg', label: 'auto publish', kind: 'data', note: 'Each change now becomes a package within minutes.', tag: { reg: 'ready Monday' } },
          { at: 'reg', note: 'More versions pile up, but nobody installs them yet.', tag: { reg: 'waiting' } },
          { from: 'shell', to: 'shop', label: 'old cart', kind: 'error', note: 'Shoppers keep the cart from the last shell release.', tag: { shop: 'wrong price' } },
          { from: 'shell', to: 'reg', label: 'build Thursday', note: 'The newest package gets in on release day, ten days after Monday.', tag: { shop: '10 days late' } },
        ],
      },
    },
  ],
  explainSimply:
    'A magazine that prints another writer’s column must wait for the next issue to correct it. A noticeboard that says “today’s column is pinned at the writer’s door” shows the correction as soon as the writer pins it up.',
  costs:
    'The shell needs one last release to switch over. A missing or broken cart is now found in the shopper’s browser, not by the build, and both sides must agree on a React version. The cart team also has a server to keep running, and a page already open keeps its old cart until reloaded.',
  lesson: { track: 'frontend', slug: 'dp-micro-frontends' },
  bottleneck: 'shop',
};
