import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const files: FlowNode = { id: 'files', label: 'team servers', x: 0.5, y: 4, w: 4.5, kind: 'server' };
const prod: FlowNode = { id: 'prod', label: 'product part', sub: 'in the browser', x: 9, y: 4, w: 4.5, kind: 'client' };
const button: FlowNode = { id: 'btn', label: 'cart button', sub: 'cart team', x: 18.5, y: 4, w: 4.5, kind: 'client' };

export const fourReacts: Scenario = {
  id: 'four-reacts',
  title: 'Four of everything',
  situation:
    'The teams have changed how they build, and each of the product page’s four parts now brings its own React: four times 60 KB compressed, all of it needed at the top of the page. The cart’s “Add to cart” button, a React component that the product part draws inside itself, fails at once with “Invalid hook call”. All four teams build with the same major version of React.',
  question: 'What do you change to end both the crash and the extra download?',
  problem: {
    label: 'Each part arrives with its own React, and the cart button fails inside the product part',
    w: 24,
    h: 8,
    nodes: [files, prod, button],
    hops: [
      { from: 'files', to: 'prod', label: 'parts + 4 Reacts', kind: 'response', note: 'Each of the four builds arrives with React packed inside.', tag: { prod: '240 KB React' } },
      { at: 'prod', note: 'The product part is drawn by the React from its own build.' },
      { from: 'prod', to: 'btn', label: 'draw inside', note: 'It places the cart team’s button among its own elements.' },
      { at: 'btn', note: 'The button’s code asks the cart’s copy of React for state, but the other copy is drawing.', set: { btn: 'down' }, tag: { btn: 'hook error' } },
    ],
  },
  options: [
    {
      id: 'on-scroll',
      text: 'Fetch each part only when the shopper scrolls to it',
      correct: false,
      why: 'Loading late helps with parts far down a page that many shoppers never reach. These parts are all needed at the top, so all four copies still arrive. The button still runs on a different copy from the part around it.',
      flow: {
        label: 'Parts load on scroll, but all are visible at once and the button still fails',
        w: 24,
        h: 8,
        nodes: [files, prod, { ...button, tone: 'down' }],
        hops: [
          { at: 'prod', note: 'Each part now waits until it is on screen. All of them are on screen at once.', tag: { prod: 'on screen' } },
          { from: 'files', to: 'prod', label: 'parts + 4 Reacts', kind: 'response', note: 'The same four builds are downloaded.', tag: { prod: '240 KB React' } },
          { from: 'prod', to: 'btn', label: 'draw inside', note: 'The product part places the button as before.' },
          { at: 'btn', note: 'Two copies of React meet again, and the button fails.', tag: { btn: 'hook error' } },
        ],
      },
    },
    {
      id: 'compress',
      text: 'Compress the four parts harder before sending them',
      correct: false,
      why: 'Stronger compression trims every text file a little and is worth switching on. The browser still unpacks and runs four separate copies of React. The crash comes from there being more than one copy, whatever its size on the way.',
      flow: {
        label: 'The files are smaller on the way, but there are still several copies of React',
        w: 24,
        h: 8,
        nodes: [files, prod, { ...button, tone: 'down' }],
        hops: [
          { at: 'files', note: 'The servers now compress harder.', tag: { files: 'smaller files' } },
          { from: 'files', to: 'prod', label: 'parts + 4 Reacts', kind: 'response', note: 'Fewer bytes travel, but all four copies are still inside.', tag: { prod: 'still 4' } },
          { from: 'prod', to: 'btn', label: 'draw inside', note: 'The button is placed inside the product part.' },
          { at: 'btn', note: 'The copies are unpacked and separate, so the button fails.', tag: { btn: 'hook error' } },
        ],
      },
    },
    {
      id: 'one-copy',
      text: 'Have all four parts use one shared copy of React',
      correct: true,
      why: 'With Module Federation, the shell and every part list `react` and `react-dom` as `shared` with `singleton: true`, and the browser loads one copy: 60 KB instead of 240 KB. The button and the part around it then use the same React, so its hooks work. All teams must now move between major versions of React together.',
      flow: {
        label: 'One copy of React is loaded for all parts, and the button works inside the product part',
        w: 24,
        h: 8,
        nodes: [files, prod, { ...button, tone: 'down' }],
        hops: [
          { at: 'files', note: 'Every build is set to share React, so the page needs only one copy.', tag: { files: 'React shared' } },
          { from: 'files', to: 'prod', label: 'parts + 1 React', kind: 'response', note: 'One copy is loaded, and it serves all the parts.', tag: { prod: '60 KB React' } },
          { from: 'prod', to: 'btn', label: 'draw inside', note: 'The product part places the button as before.' },
          { at: 'btn', note: 'Part and button talk to the same React, so the state works.', set: { btn: 'good' }, tag: { btn: 'works' } },
        ],
      },
    },
  ],
  explainSimply:
    'Four cooks each bring their own full spice rack into one small kitchen. It is heavy to carry, and one cook reaching into the wrong rack finds nothing labelled as expected. Keep one rack that all four use.',
  costs:
    'A React upgrade to a new major version must now be planned across four teams. A mismatch shows up in the shopper’s browser, not in any build, so the versions need watching.',
  lesson: { track: 'frontend', slug: 'dp-micro-frontends' },
  bottleneck: 'btn',
};
