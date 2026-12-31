import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const extraCent: Scenario = {
  id: 'extra-cent',
  title: 'A total that does not match',
  situation:
    'A clerk ticks two small orders, of €0.10 and €0.20, and the page shows their total as €0.30000000000000004 with a red “does not match the invoice” mark. The database stores whole cents, but the API sends `total_cents / 100`. The page adds those numbers and compares the sum with the invoice’s 0.3 using `===`.',
  question: 'How do you make the total right and the mark green?',
  problem: {
    label: 'Adding two decimal amounts gives a number slightly above the invoice total',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'db', to: 'api', label: '10 and 20', kind: 'data', note: 'The database holds exact whole cents.' },
      { from: 'api', to: 'table', label: '0.1 and 0.2', kind: 'response', note: 'The API turns them into euros before sending.' },
      { at: 'table', note: 'Neither number can be stored exactly, and their sum is not the same value as 0.3.', tag: { table: '0.30000000000000004' } },
      { from: 'table', to: 'staff', label: 'no match', kind: 'error', note: 'The sum looks wrong and the invoice check fails.', set: { table: 'hot' } },
    ],
  },
  options: [
    {
      id: 'round-first',
      text: 'Round every amount to 2 decimals before adding them',
      correct: false,
      why: 'Rounding helps to tidy a result, such as a price after a discount. `0.1` and `0.2` already have 2 decimals, and rounding returns the same inexact numbers, so their sum does not change.',
      flow: {
        label: 'Rounding the parts leaves them exactly as they were',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '0.1 and 0.2', kind: 'response', note: 'The same amounts arrive.' },
          { at: 'table', note: 'Rounding each to 2 decimals gives back the same two numbers.', tag: { table: 'no change' } },
          { from: 'table', to: 'staff', label: 'no match', kind: 'error', note: 'The sum is off as before.' },
        ],
      },
    },
    {
      id: 'format-sum',
      text: 'Show the total with `toFixed(2)` to hide the extra digits',
      correct: false,
      why: '`toFixed(2)` is a fine way to print an amount, and the screen would read €0.30. It makes a text for display only: the number that `===` compares is still not 0.3, so the mark stays red.',
      flow: {
        label: 'The text looks right while the compared number is unchanged',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '0.1 and 0.2', kind: 'response', note: 'The page adds them as before.' },
          { from: 'table', to: 'staff', label: '€0.30', kind: 'response', note: 'Only the printed text is shortened.' },
          { at: 'table', note: 'The check still compares the unrounded sum with 0.3.', tag: { table: 'mark still red' } },
        ],
      },
    },
    {
      id: 'sum-cents',
      text: 'Send cents, add and compare them, and divide only to show',
      correct: true,
      why: 'Whole numbers like 10 and 20 are exact, so the sum is exactly 30 and equals the invoice’s 30 cents. Send `total_cents` as it is, for the invoice too, and divide by 100 only when writing the euros on screen.',
      flow: {
        label: 'Whole cents are added and compared exactly, then shown as euros',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'db', to: 'api', label: '10 and 20', kind: 'data', note: 'The stored cents are read.' },
          { from: 'api', to: 'table', label: '10 and 20', kind: 'response', note: 'No division happens on the way.' },
          { at: 'table', note: 'The sum is 30, and the invoice says 30.', tag: { table: '30 === 30' } },
          { from: 'table', to: 'staff', label: '€0.30', kind: 'response', note: 'Dividing is the last step, for the eyes only.', set: { table: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'You cannot write one third exactly in decimals, and a computer has the same trouble with 0.1. So count coins instead: ten cents plus twenty cents is always thirty.',
  costs:
    'Every place that reads the API now has to know the unit is cents, so name the fields that way and change the readers together. Taxes and percentages still produce parts of a cent, and you need one agreed rounding rule for them.',
  lesson: { track: 'generic-cs', slug: 'floating-point' },
  bottleneck: 'table',
};
