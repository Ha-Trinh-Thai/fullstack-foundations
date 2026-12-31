import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const page: FlowNode = { id: 'page', label: 'order page', x: 0.3, y: 3, w: 4, h: 2, kind: 'client' };
const count: FlowNode = { id: 'count', label: 'ways(n)', sub: 'calls itself', x: 10, y: 3, w: 4.2, h: 2, kind: 'pattern' };

export const packingWays: Scenario = {
  id: 'packing-ways',
  title: 'Forty mugs, frozen page',
  situation:
    'The order page shows in how many ways mugs can be packed into boxes of one or two, where the order of the boxes counts, and for 40 mugs it freezes for about 3 seconds. The function returns `ways(n - 1) + ways(n - 2)`, with 1 for 0 or 1 mugs, and makes 331,160,281 calls for 40 without any stack error. Most orders are for a number of mugs the page has not counted before.',
  question: 'What change stops the page from freezing?',
  problem: {
    label: 'The counting function asks the same smaller questions again and again',
    w: 24,
    h: 10.5,
    nodes: [page, count],
    hops: [
      { from: 'page', to: 'count', label: 'ways(40)', note: 'A customer orders 40 mugs.' },
      { at: 'count', note: 'It asks for 39 and 38, and working out 39 asks for 38 all over again.', tag: { count: 'repeats' } },
      { at: 'count', note: 'The repeats multiply into 331 million calls.', set: { count: 'hot' }, tag: { count: '331M calls' } },
      { from: 'count', to: 'page', label: '165,580,141', kind: 'response', note: 'The right number arrives, after about 3 seconds of frozen page.' },
    ],
  },
  options: [
    {
      id: 'own-stack',
      text: 'Replace the recursion with a stack of our own',
      correct: false,
      why: 'Your own stack helps when recursion goes so deep that it overflows. Here it is only about 40 levels deep, with no error. The same 331 million questions would still be worked through.',
      flow: {
        label: 'A hand-made stack does the same repeated work as the recursive calls',
        w: 24,
        h: 10.5,
        nodes: [page, { ...count, tone: 'hot', sub: 'loop and stack' }],
        hops: [
          { from: 'page', to: 'count', label: 'ways(40)', note: 'The same order is counted with a loop.' },
          { at: 'count', note: 'Each question is pushed on the stack, repeats included.', tag: { count: 'same repeats' } },
          { from: 'count', to: 'page', label: 'still slow', kind: 'error', note: 'The work has not shrunk, so the page still freezes.' },
        ],
      },
    },
    {
      id: 'save-final',
      text: 'Save the final answer for each order size',
      correct: false,
      why: 'Here an answer is saved and looked up only for a whole order, so a repeat of the same size is instant. Most sizes here are new. The first count of 40 makes all its calls, as before.',
      flow: {
        label: 'Only finished orders are remembered, so a new size is still counted from scratch',
        w: 24,
        h: 10.5,
        nodes: [page, { ...count, tone: 'hot' }, { id: 'saved', label: 'saved answers', sub: 'per order', x: 18.5, y: 3, w: 4.8, h: 2, kind: 'cache' }],
        hops: [
          { from: 'page', to: 'count', label: 'ways(40)', note: 'No one has ordered 40 yet.' },
          { from: 'count', to: 'saved', label: '40 known?', note: 'The page looks for a saved answer and finds none.' },
          { at: 'count', note: 'So the full count runs, with every repeat inside it.', tag: { count: '331M calls' } },
          { from: 'count', to: 'saved', label: 'store 40', kind: 'data', note: 'Only the next order for exactly 40 benefits.', tag: { saved: 'just 40' } },
        ],
      },
    },
    {
      id: 'save-smaller',
      text: 'Save each smaller count as it is worked out',
      correct: true,
      why: 'This is memoization: the function looks in a map before it computes, and stores what it computes, at every level. Each number of mugs is then worked out once, so 40 mugs takes 79 calls in place of 331 million. If you keep the map between orders, later ones can reuse it.',
      flow: {
        label: 'The function checks a map at every level, so each number of mugs is counted only once',
        w: 24,
        h: 10.5,
        nodes: [page, { ...count, tone: 'hot' }, { id: 'memo', label: 'map', sub: 'mugs to ways', x: 18.5, y: 3, w: 4.8, h: 2, kind: 'cache' }],
        hops: [
          { from: 'page', to: 'count', label: 'ways(40)', note: 'The customer orders 40 mugs.' },
          { from: 'count', to: 'memo', label: '38 known?', note: 'Every call looks in the map before doing any work.' },
          { from: 'count', to: 'memo', label: 'store 38', kind: 'data', note: 'Each new result is kept, so nobody works it out twice.', tag: { memo: 'filling' } },
          { at: 'count', note: 'Only 79 calls are needed for 40 mugs.', set: { count: 'good' }, tag: { count: '79 calls' } },
          { from: 'count', to: 'page', label: '165,580,141', kind: 'response', note: 'The page shows the number without a pause.' },
        ],
      },
    },
  ],
  explainSimply:
    'If someone asks you the same sum over and over while you work, write each answer on a sticky note. Next time you read the note and do not work it out again.',
  costs:
    'The map takes memory, one entry for each number of mugs, and must be cleared if the box sizes change. For very large orders the recursion could still go too deep, and the counts grow past what a normal JavaScript number holds exactly, so limit the size or use a loop with `BigInt`.',
  lesson: { track: 'generic-cs', slug: 'memoization-tabulation' },
  bottleneck: 'count',
};
