import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const loop: FlowNode = { id: 'loop', label: 'loop', sub: 'three passes', x: 0.5, y: 1, w: 5, h: 2, kind: 'plain' };
const counter: FlowNode = { id: 'var', label: 'variable', sub: 'i', x: 9.5, y: 4, w: 5, h: 2, kind: 'cache' };
const timers: FlowNode = { id: 'timer', label: 'three timers', x: 0.5, y: 7.5, w: 5, h: 2, kind: 'queue' };
const page: FlowNode = { id: 'page', label: 'page', sub: 'reminders', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const sameReminder: Scenario = {
  id: 'same-reminder',
  title: 'Three empty reminders',
  situation:
    'A shopper saved three products, and the page should remind them of each, one second apart. The script runs `for (var i = 0; i < 3; i++) setTimeout(() => showReminder(saved[i]), 1000 * (i + 1));`. All three reminders appear on time, but each one says “Still want undefined?”.',
  question: 'What do you change so each reminder names its own product?',
  problem: {
    label: 'The loop ends before any timer runs, so all three timers read a counter that is already 3',
    w: 24,
    h: 10.5,
    nodes: [loop, counter, timers, page],
    hops: [
      { from: 'loop', to: 'timer', label: 'three timers', note: 'Each pass sets a timer. Nothing reads the list yet.' },
      { from: 'loop', to: 'var', label: 'i++', kind: 'data', note: 'The loop finishes at once, and leaves `i` at 3.', tag: { var: 'i = 3' } },
      { from: 'var', to: 'timer', label: 'reads 3', kind: 'data', note: 'A second later the first timer looks up `i`. The list only has places 0, 1 and 2.' },
      { from: 'timer', to: 'page', label: 'undefined', kind: 'error', note: 'All three timers read the same `i`, so all three show an empty reminder.', set: { page: 'hot' }, tag: { page: 'no product' } },
    ],
  },
  options: [
    {
      id: 'block-counter',
      text: 'Declare the counter in the loop with `let`',
      correct: true,
      why: 'With `let` in the `for` line, every pass gets its own `i`, and each timer keeps the one from its pass: 0, 1 and 2. It has to be in the `for` line. A `let i` declared above the loop would be one shared variable again.',
      flow: {
        label: 'Each pass has its own counter, so the timers read 0, 1 and 2 and name three products',
        w: 24,
        h: 10.5,
        nodes: [loop, counter, timers, { ...page, tone: 'hot' }],
        hops: [
          { from: 'loop', to: 'var', label: 'new i per pass', kind: 'data', note: 'There are now three separate counters, one for each pass.', tag: { var: '0, 1, 2' } },
          { from: 'loop', to: 'timer', label: 'three timers', note: 'Each timer’s function remembers the counter of its own pass.' },
          { from: 'var', to: 'timer', label: 'own i', kind: 'data', note: 'When a timer runs, its counter still holds the number from that pass.' },
          { from: 'timer', to: 'page', label: 'three products', kind: 'response', note: 'The reminders name the first, second and third product.', set: { page: 'good' }, tag: { page: 'all named' } },
        ],
      },
    },
    {
      id: 'var-copy',
      text: 'Copy the product into a `var` inside the loop',
      correct: false,
      why: 'Saving a value inside the loop helps when each pass gets its own variable to hold it. A `var` belongs to the whole function, not to one pass, so there is still only one. Each pass overwrites it, and all three reminders name the third product.',
      flow: {
        label: 'One shared copy is overwritten on every pass, so all three reminders name the last product',
        w: 24,
        h: 10.5,
        nodes: [loop, { ...counter, sub: 'item' }, timers, { ...page, tone: 'hot' }],
        hops: [
          { from: 'loop', to: 'var', label: 'item = saved[i]', kind: 'data', note: 'Three passes write into the same `item`, one after another.', tag: { var: 'product 3' } },
          { from: 'loop', to: 'timer', label: 'three timers', note: 'All three functions point at that one variable.' },
          { from: 'var', to: 'timer', label: 'product 3', kind: 'data', note: 'By the time they run, only the last value is left.' },
          { from: 'timer', to: 'page', label: 'same one, 3 times', kind: 'error', note: 'No reminder is empty now, but two products are never mentioned.', tag: { page: 'all third' } },
        ],
      },
    },
    {
      id: 'wider-gaps',
      text: 'Leave ten seconds between the timers',
      correct: false,
      why: 'More space helps when the reminders cover each other on the page. The loop does not wait for its timers, so it is over long before the first one runs. However far apart they are, all three find `i` at 3.',
      flow: {
        label: 'The loop is over before the first timer runs, however far apart the timers are',
        w: 24,
        h: 10.5,
        nodes: [loop, counter, timers, { ...page, tone: 'hot' }],
        hops: [
          { from: 'loop', to: 'timer', label: '10 s apart', note: 'The three timers are set in a row, without waiting.' },
          { from: 'loop', to: 'var', label: 'i++', kind: 'data', note: 'The loop still finishes at once.', tag: { var: 'i = 3' } },
          { from: 'var', to: 'timer', label: 'reads 3', kind: 'data', note: 'Ten seconds later the first timer looks up the same number as before.' },
          { from: 'timer', to: 'page', label: 'undefined', kind: 'error', note: 'The empty reminders just arrive further apart.', tag: { page: 'no product' } },
        ],
      },
    },
  ],
  explainSimply:
    'Three notes all say “read the number on the whiteboard”. By the time anyone reads them, the board has moved on to 3. Give each note its own copy of the number instead.',
  costs:
    'Very little. The fix depends on where `let` is written, which is easy to undo by moving the declaration out of the loop. A `const item = saved[i]` inside the loop would also work.',
  lesson: { track: 'frontend', slug: 'closures-scope' },
  bottleneck: 'page',
};
