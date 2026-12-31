import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shell: FlowNode = { id: 'shell', label: 'shell', sub: 'and header', x: 0.5, y: 4, kind: 'pattern' };
const search: FlowNode = { id: 'search', label: 'search part', x: 17, y: 0.8, w: 4.5, kind: 'client' };
const product: FlowNode = { id: 'prod', label: 'product part', x: 17, y: 4, w: 4.5, kind: 'client' };
const cart: FlowNode = { id: 'cart', label: 'cart part', x: 17, y: 7.2, w: 4.5, kind: 'client' };
const parts = [shell, search, product, cart];

export const halfRebrand: Scenario = {
  id: 'half-rebrand',
  title: 'Half a new look',
  situation:
    'The shop has a new main colour, and half of the page still shows the old one. The colour code is typed out 140 times across the four teams’ projects. The teams build and release on different days.',
  question: 'What do you change so that the next colour change reaches the whole page at once?',
  problem: {
    label: 'Each project holds its own copies of the colour, so the page changes one team at a time',
    w: 24,
    h: 10,
    nodes: parts,
    hops: [
      { at: ['shell', 'search', 'prod', 'cart'], note: 'Each project has the colour typed into its own files.', tag: { shell: '20 copies', search: '30 copies', prod: '50 copies', cart: '40 copies' } },
      { at: ['shell', 'search'], note: 'Two teams have released the new colour.', set: { shell: 'good', search: 'good' }, tag: { shell: 'new colour', search: 'new colour' } },
      { at: ['prod', 'cart'], note: 'The other two have not released yet, so one page shows both.', set: { prod: 'hot', cart: 'hot' }, tag: { prod: 'old colour', cart: 'old colour' } },
    ],
  },
  options: [
    {
      id: 'token',
      text: 'Name the colour once in the shell, and use that name in every part',
      correct: true,
      why: 'The shell defines a CSS variable such as `--accent`, and every part writes `var(--accent)` instead of the code. This is a design token: a design decision with a name. A later change edits one line in the shell and reaches all the parts together, even inside a shadow DOM, once the shell ships it.',
      flow: {
        label: 'The shell defines the colour once, and every part reads it by name',
        w: 24,
        h: 10,
        nodes: [shell, search, product, { ...cart, tone: 'hot' }],
        hops: [
          { at: ['search', 'prod', 'cart'], note: 'One last round: each team replaces its typed codes with the name.', tag: { search: 'uses name', prod: 'uses name', cart: 'uses name' } },
          { at: 'shell', note: 'Later the colour changes again, in one line of the shell.', tag: { shell: 'one line' } },
          { from: 'shell', to: ['search', 'prod', 'cart'], label: '--accent', kind: 'data', note: 'The browser gives every part the value the shell defines now.', set: { search: 'good', prod: 'good', cart: 'good' }, tag: { search: 'new colour', prod: 'new colour', cart: 'new colour' } },
        ],
      },
    },
    {
      id: 'replace',
      text: 'Find and replace the old colour code in all four projects at once',
      correct: false,
      why: 'A search and replace is a quick way to finish today’s change, as long as every copy is written the same way. It still goes live on four different release days. The next change starts again with 140 copies.',
      flow: {
        label: 'All copies are replaced, but the teams release on different days',
        w: 24,
        h: 10,
        nodes: [shell, search, product, { ...cart, tone: 'hot' }],
        hops: [
          { at: ['shell', 'search', 'prod', 'cart'], note: 'All 140 copies are edited in one go.', tag: { shell: 'edited', search: 'edited', prod: 'edited', cart: 'edited' } },
          { at: ['shell', 'search', 'prod'], note: 'Each project still has to be released, on its own day.', set: { shell: 'good', search: 'good', prod: 'good' }, tag: { shell: 'live', search: 'live', prod: 'live' } },
          { at: 'cart', note: 'Until the last release, the page is mixed again.', tag: { cart: 'old colour' } },
        ],
      },
    },
    {
      id: 'package',
      text: 'Publish the colour in a package that each of the four teams installs',
      correct: false,
      why: 'A shared package is a good home for tokens and buttons, and it ends the retyping. But each team builds with the version it has installed. After a change, the page stays mixed until the last team updates and releases.',
      flow: {
        label: 'A colour package is published, and each team picks it up at a different time',
        w: 24,
        h: 10,
        nodes: [shell, search, product, { ...cart, tone: 'hot' }, { id: 'pkg', label: 'colour package', x: 7.5, y: 0.8, w: 4.5, kind: 'external' }],
        hops: [
          { at: 'pkg', note: 'The next colour is published as a new version.', tag: { pkg: 'version 2' } },
          { from: 'pkg', to: ['shell', 'search'], label: 'install', kind: 'data', note: 'Two teams update and release this week.', set: { shell: 'good', search: 'good' }, tag: { shell: 'new colour', search: 'new colour' } },
          { at: ['prod', 'cart'], note: 'The others are still built with version 1.', tag: { prod: 'old colour', cart: 'old colour' } },
        ],
      },
    },
  ],
  explainSimply:
    'Instead of each shop assistant remembering today’s price, everyone reads the one board at the front. Change the board and everybody says the new price from that moment.',
  costs:
    'Each team has one last round of edits, and every part now depends on the shell for that name. A change also waits for the shell’s release day, up to two weeks, and someone must own the list of names.',
  lesson: { track: 'frontend', slug: 'dp-design-systems' },
  bottleneck: 'cart',
};
