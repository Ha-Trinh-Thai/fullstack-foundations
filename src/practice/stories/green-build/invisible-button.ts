import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'developer', x: 0.5, y: 1, kind: 'client' };
const page: FlowNode = { id: 'page', label: 'product page', x: 9.5, y: 1, w: 5, kind: 'client' };
const tests: FlowNode = { id: 'tests', label: 'browser tests', x: 18.5, y: 1, w: 5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shoppers', x: 9.5, y: 7.5, w: 5, kind: 'client' };

export const invisibleButton: Scenario = {
  id: 'invisible-button',
  title: 'The Buy button that vanished',
  situation:
    'A style change painted the Buy button and its text white on a white page, and sales stopped. The browser tests stayed green: they find the button by its name, click it and see the item land in the basket.',
  question: 'What would have flagged this change before shoppers saw it?',
  problem: {
    label: 'A white button on a white page still passes the click tests, but shoppers cannot see it',
    w: 24,
    h: 10.5,
    nodes: [dev, page, tests, shop],
    hops: [
      { from: 'dev', to: 'page', label: 'new styles', note: 'A shared colour changes to white.', tag: { page: 'white on white' } },
      { from: 'tests', to: 'page', label: 'click “Buy”', note: 'The test finds the button in the page’s structure.' },
      { from: 'page', to: 'tests', label: 'item added', kind: 'response', note: 'It is there and it works, so the test passes.', set: { tests: 'good' } },
      { from: 'page', to: 'shop', label: 'released', kind: 'event', note: 'The new styles go live.' },
      { at: 'shop', note: 'People see an empty space where the button should be.', set: { shop: 'down' }, tag: { shop: 'cannot find it' } },
    ],
  },
  options: [
    {
      id: 'screenshots',
      text: 'Compare screenshots with approved ones',
      correct: true,
      why: 'The test takes a picture of the page, or of the buy area, and compares it pixel by pixel with an approved one. A button that turns white differs in thousands of pixels, so the test fails and shows a picture of the difference. A person then decides if the change was meant.',
      flow: {
        label: 'A picture of the page differs from the approved one, so the change is stopped and repaired',
        w: 24,
        h: 10.5,
        nodes: [dev, page, tests, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'page', label: 'new styles', note: 'The same colour change is proposed.' },
          { from: 'tests', to: 'page', label: 'take a picture', note: 'The approved picture shows a dark button.' },
          { from: 'page', to: 'tests', label: 'pixels differ', kind: 'error', note: 'Far more than the small allowance for noise.', set: { tests: 'hot' } },
          { at: 'tests', note: 'The report shows where the two pictures differ: the button is gone.', tag: { tests: 'diff image' } },
          { from: 'dev', to: 'page', label: 'fixed colour', kind: 'response', note: 'The picture matches again.', set: { tests: 'good' } },
          { from: 'page', to: 'shop', label: 'released', kind: 'event', note: 'Shoppers get a button they can see.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'visible-assert',
      text: 'Assert that the Buy button is visible',
      correct: false,
      why: 'Such an assertion catches a button hidden with `display: none` or one with no size. To the test tool a white button on white is still visible: it takes up space and can be clicked. Colour is not part of that check.',
      flow: {
        label: 'A visibility assertion passes for a white button on a white page',
        w: 24,
        h: 10.5,
        nodes: [dev, page, tests, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'page', label: 'new styles', note: 'The button turns white.' },
          { from: 'tests', to: 'page', label: 'is it visible?', note: 'The new line asks before clicking.' },
          { from: 'page', to: 'tests', label: 'yes', kind: 'response', note: 'It has a size and is not hidden.', tag: { tests: 'passes' } },
          { from: 'page', to: 'shop', label: 'released', kind: 'event', note: 'Nobody can see where to buy.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'more-browsers',
      text: 'Run the click test in two more browsers',
      correct: false,
      why: 'Other browsers can reveal a script or layout that breaks in only one of them. These styles are white in all of them, and a click does not look at colour in any of them.',
      flow: {
        label: 'The click test passes in every browser while the button stays invisible',
        w: 24,
        h: 10.5,
        nodes: [dev, page, tests, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'page', label: 'new styles', note: 'White is white in every engine.' },
          { from: 'tests', to: 'page', label: 'click in three', note: 'The same test now runs three times.' },
          { from: 'page', to: 'tests', label: 'three passes', kind: 'response', note: 'Each browser clicks the unseen button happily.' },
          { from: 'page', to: 'shop', label: 'released', kind: 'event', note: 'The team is now more confident, and wrong.', set: { shop: 'down' } },
        ],
      },
    },
  ],
  explainSimply:
    'Someone who knows where the light switch is can press it in the dark, so asking them will not tell you it is hard to see. Compare a photo of the wall with yesterday’s photo, and the change jumps out.',
  costs:
    'Pictures must be taken in one fixed environment, with changing content masked, and approved again after each intended redesign. Only the pages and sizes you photograph are covered. An automated contrast scan such as axe is a useful extra for text that is hard to read, but it may only mark an exact colour match for review.',
  lesson: { track: 'testing', slug: 'visual-a11y-testing' },
  bottleneck: 'shop',
};
