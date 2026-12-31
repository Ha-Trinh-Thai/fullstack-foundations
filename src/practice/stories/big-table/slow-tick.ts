import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };

export const slowTick: Scenario = {
  id: 'slow-tick',
  title: 'One tick, a long wait',
  situation:
    'On a React part of the page with 2,000 rows loaded, each click on a checkbox takes about 300 ms to show. Each row is wrapped in `memo` and gets `order`, `ticked` and `onToggle={(id) => toggle(id)}`; ticking changes only the set of ticked ids, which `toggle` updates from the previous set. The React Profiler shows all 2,000 rows rendering on every click, about 0.15 ms each.',
  question: 'What do you change so that ticking a box feels instant?',
  problem: {
    label: 'One click renders all two thousand rows, although one row changed',
    w: 24,
    h: 8,
    nodes: [staff, table, api],
    hops: [
      { from: 'api', to: 'table', label: 'rows', kind: 'response', note: 'After much scrolling, 2,000 orders are on the page.', tag: { table: '2,000 rows' } },
      { from: 'staff', to: 'table', label: 'tick row 7', note: 'Only this row’s `ticked` value changes.' },
      { at: 'table', note: 'Every row receives an `onToggle` written during this render.', tag: { table: '2,000 render' } },
      { at: 'table', note: '2,000 rows at 0.15 ms each is 300 ms of work.', set: { table: 'hot' }, tag: { table: '300 ms' } },
      { from: 'table', to: 'staff', label: 'late tick', kind: 'error', note: 'The box changes long after the click.' },
    ],
  },
  options: [
    {
      id: 'stable-toggle',
      text: 'Hand every row one unchanging `onToggle` via `useCallback`',
      correct: true,
      why: '`useCallback` with an empty dependency list returns the same function on every render, so for 1,999 rows all three props are unchanged and `memo` skips them. Call `setTicked(prev => ...)` directly inside it: the empty list is safe because that form needs nothing from the current render.',
      flow: {
        label: 'With the same function each time, only the ticked row renders',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api],
        hops: [
          { from: 'staff', to: 'table', label: 'tick row 7', note: 'The set of ticked ids changes.' },
          { at: 'table', note: '`memo` compares the props of each row. The function and the order are the same as before.', tag: { table: 'comparing' } },
          { at: 'table', note: 'Only row 7 has a new `ticked` value, so only it renders.', tag: { table: '1 renders' } },
          { from: 'table', to: 'staff', label: 'tick shown', kind: 'response', note: 'The comparisons cost far less than 2,000 renders.', set: { table: 'good' } },
        ],
      },
    },
    {
      id: 'compare-order',
      text: 'Tell `memo` to compare only the `order` prop of each row',
      correct: false,
      why: 'A custom comparison can skip props that truly do not affect the output. `ticked` does: with it ignored, row 7 is skipped like all the others, and its box does not change.',
      flow: {
        label: 'Every row is skipped, including the one that should change',
        w: 24,
        h: 8,
        nodes: [staff, table, api],
        hops: [
          { from: 'staff', to: 'table', label: 'tick row 7', note: 'The set of ticked ids changes.' },
          { at: 'table', note: 'Each row’s `order` is unchanged, so every row is skipped.', tag: { table: '0 render' } },
          { from: 'table', to: 'staff', label: 'no tick', kind: 'error', note: 'The click is fast and shows nothing.', set: { table: 'hot' }, tag: { table: 'box stays empty' } },
        ],
      },
    },
    {
      id: 'delay-tick',
      text: 'Wait 200 ms after a click, then update the ticked rows',
      correct: false,
      why: 'Waiting helps when many events arrive and only the last one matters, as with typing in a search box. A single tick still renders 2,000 rows, so it now appears after about 500 ms.',
      flow: {
        label: 'A delay is added in front of the same amount of work',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api],
        hops: [
          { from: 'staff', to: 'table', label: 'tick row 7', note: 'The page starts a timer and shows nothing yet.' },
          { at: 'table', note: 'After 200 ms the set changes and all the rows render.', tag: { table: '2,000 render' } },
          { from: 'table', to: 'staff', label: '500 ms later', kind: 'error', note: 'The wait is added to the work, not taken from it.' },
        ],
      },
    },
  ],
  explainSimply:
    'A teacher re-checks only the homework that changed. If every pupil hands in a fresh copy of the same page each day, she has to check them all, so give them one page to keep.',
  costs:
    'It works only while every row prop keeps its identity: one new object or function written in the list brings all the renders back. React still walks the list and compares 2,000 rows on each tick.',
  lesson: { track: 'frameworks', slug: 'memoization' },
  bottleneck: 'table',
};
