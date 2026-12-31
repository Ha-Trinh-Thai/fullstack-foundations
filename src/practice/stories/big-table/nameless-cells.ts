import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'clerk', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const reader: FlowNode = { id: 'reader', label: 'screen reader', x: 8, y: 3, w: 4.8, h: 2, kind: 'worker' };
const table: FlowNode = { id: 'table', label: 'order list', sub: 'div boxes', x: 18, y: 3, w: 4.5, h: 2, kind: 'client' };

export const namelessCells: Scenario = {
  id: 'nameless-cells',
  title: 'Fourteen of what?',
  situation:
    'A clerk who uses a screen reader moves along an order’s row and hears “Marta”, “14”, “3”, with no word on what the numbers mean. The list is built from `div` boxes laid out with CSS grid, and the column names are just a first line of boxes.',
  question: 'How do you let her hear what each number is?',
  problem: {
    label: 'The screen reader gets loose text with no link between a number and its column name',
    w: 24,
    h: 8,
    nodes: [staff, reader, table],
    hops: [
      { from: 'table', to: 'reader', label: 'plain text', kind: 'data', note: 'A `div` says nothing about rows or columns.' },
      { from: 'staff', to: 'reader', label: 'next cell', note: 'She moves along one order.' },
      { from: 'reader', to: 'staff', label: '“14”', kind: 'error', note: 'Only the text of the box is read.', set: { reader: 'hot' }, tag: { reader: 'no column' } },
      { at: 'staff', note: 'Is it 14 items, 14 euros or 14 days? She has to go to the top and count.', tag: { staff: 'guessing' } },
    ],
  },
  options: [
    {
      id: 'table-elements',
      text: 'Rebuild it as a `<table>` with a `<th>` for each column',
      correct: true,
      why: 'Native table elements tell the browser which cells are headings, rows and data. A screen reader can then say the column name, such as “Items, 14”, as she moves along a row. Use `<tr>` for each order and `<th scope="col">` for each name.',
      flow: {
        label: 'Table elements let the screen reader announce the column with each value',
        w: 24,
        h: 8,
        nodes: [staff, reader, { ...table, sub: 'table', tone: 'active' }],
        hops: [
          { from: 'table', to: 'reader', label: 'rows, heads', kind: 'data', note: 'The browser now knows how cells and column names belong together.' },
          { from: 'staff', to: 'reader', label: 'next cell', note: 'She moves with the reader’s table keys.' },
          { from: 'reader', to: 'staff', label: '“Items, 14”', kind: 'response', note: 'The column name comes with the value.', set: { reader: 'good' } },
        ],
      },
    },
    {
      id: 'bigger-headings',
      text: 'Make the column names larger, bolder and higher in contrast',
      correct: false,
      why: 'Stronger headings help people who see the screen poorly, and that is worth doing. A screen reader reads the structure and the text, not the size or colour, so it says the same as before.',
      flow: {
        label: 'A visual change does not reach the screen reader',
        w: 24,
        h: 8,
        nodes: [staff, reader, table],
        hops: [
          { at: 'table', note: 'The first line of boxes now looks much stronger.', tag: { table: 'bold names' } },
          { from: 'staff', to: 'reader', label: 'next cell', note: 'She moves along the order again.' },
          { from: 'reader', to: 'staff', label: '“14”', kind: 'error', note: 'The boxes are still unconnected text.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'summary-above',
      text: 'Add a sentence above the list naming the columns in order',
      correct: false,
      why: 'A short description helps someone learn how a page is laid out. She would have to remember the order and count the cells as she goes, on every row, all day.',
      flow: {
        label: 'The column order is read once and then has to be remembered',
        w: 24,
        h: 8,
        nodes: [staff, reader, table],
        hops: [
          { from: 'table', to: 'reader', label: 'a sentence', kind: 'data', note: 'It lists the names once, at the top.' },
          { from: 'reader', to: 'staff', label: '“Name, Items…”', note: 'She has to hold the order in her head.' },
          { from: 'reader', to: 'staff', label: '“14”', kind: 'error', note: 'At the value itself there is still no name.', set: { reader: 'hot' }, tag: { reader: 'no column' } },
        ],
      },
    },
  ],
  explainSimply:
    'Reading a bare list of numbers over the phone is useless. A proper form with labelled columns lets the reader say “items, fourteen”.',
  costs:
    'Table layout is less free than grid, and giving table elements `display: grid` or `block` can remove their table meaning in some browsers. Check the result with a real screen reader.',
  lesson: { track: 'frontend', slug: 'semantic-html' },
  bottleneck: 'reader',
};
