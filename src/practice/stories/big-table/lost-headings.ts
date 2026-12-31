import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };

export const lostHeadings: Scenario = {
  id: 'lost-headings',
  title: 'Which column was that?',
  situation:
    'The column headings used to stay at the top of the window while staff scrolled down the orders, and since a style change last week they scroll away. The change rounded the corners of the box around the table; the heading cells still have `position: sticky` and `top: 0`. Column widths follow the longest text loaded so far.',
  question: 'How do you get the headings to stay again?',
  problem: {
    label: 'The box around the table now keeps the headings from sticking to the window',
    w: 24,
    h: 8,
    nodes: [staff, table],
    hops: [
      { at: 'table', note: 'The new style on the box is `border-radius` with `overflow: hidden`.', tag: { table: 'rounded box' } },
      { at: 'table', note: 'The headings now stick inside that box, which never scrolls. The window does.' },
      { from: 'staff', to: 'table', label: 'scroll', note: 'The box moves up with the page, headings and all.' },
      { from: 'table', to: 'staff', label: 'bare numbers', kind: 'error', note: 'After a screenful, nothing says which column is which.', set: { table: 'hot' }, tag: { table: 'headings gone' } },
    ],
  },
  options: [
    {
      id: 'higher-z',
      text: 'Give the heading cells a much higher `z-index` value',
      correct: false,
      why: '`z-index` decides what paints on top, so it helps when rows slide over a stuck heading. Here the headings are not covered: they have left the window.',
      flow: {
        label: 'A higher layer number does not stop the headings leaving the window',
        w: 24,
        h: 8,
        nodes: [staff, table],
        hops: [
          { at: 'table', note: 'The headings now paint above everything in their group.', tag: { table: 'z-index 999' } },
          { from: 'staff', to: 'table', label: 'scroll', note: 'They still move with the box.' },
          { from: 'table', to: 'staff', label: 'gone', kind: 'error', note: 'Being on top does not help a row that is off screen.', set: { table: 'hot' } },
        ],
      },
    },
    {
      id: 'drop-overflow',
      text: 'Take `overflow: hidden` off the box around the table',
      correct: true,
      why: 'A box with `overflow: hidden` counts as a scroll container, and sticky headings stick to the nearest one. Without it they measure against the window again. To keep round corners, round the corner cells, or use `overflow: clip`, which cuts without making a scroll container.',
      flow: {
        label: 'Without the hidden overflow the headings stick to the window',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }],
        hops: [
          { at: 'table', note: 'No box between the headings and the window scrolls or clips them in this way.' },
          { from: 'staff', to: 'table', label: 'scroll', note: 'The rows move under the headings.' },
          { from: 'table', to: 'staff', label: 'names stay', kind: 'response', note: 'The headings hold at the top until the table ends.', set: { table: 'good' } },
        ],
      },
    },
    {
      id: 'fixed-row',
      text: 'Switch the heading row to `position: fixed` at the top',
      correct: false,
      why: 'A fixed element does stay in the window, which suits a toolbar. A fixed row leaves the table layout, so its cells stop sharing widths with the columns, and it stays there even after the table has scrolled past.',
      flow: {
        label: 'A fixed heading row stays but no longer lines up with its columns',
        w: 24,
        h: 8,
        nodes: [staff, table],
        hops: [
          { at: 'table', note: 'The row is taken out of the table and placed against the window.' },
          { from: 'staff', to: 'table', label: 'scroll', note: 'The row stays at the top.' },
          { from: 'table', to: 'staff', label: 'out of line', kind: 'error', note: 'The names sit over the wrong columns.', set: { table: 'hot' }, tag: { table: 'misaligned' } },
        ],
      },
    },
  ],
  explainSimply:
    'A note that should stay at the top of your window was stuck inside a picture frame instead. It now goes wherever the frame goes, so take it out of the frame.',
  costs:
    'The box no longer cuts off what sticks out of it, so wide content can spill past its edge. A wrapper that scrolls sideways would be a scroll container again and break the headings in the same way.',
  lesson: { track: 'frontend', slug: 'css-positioning' },
  bottleneck: 'table',
};
