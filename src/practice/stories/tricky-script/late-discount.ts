import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'script', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const promise: FlowNode = { id: 'promise', label: 'promise line', sub: 'show total', x: 9.5, y: 1, w: 5, h: 2, kind: 'pattern' };
const timer: FlowNode = { id: 'timer', label: 'timer', sub: 'discount, 10 ms', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'queue' };
const page: FlowNode = { id: 'page', label: 'page', sub: 'total', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const lateDiscount: Scenario = {
  id: 'late-discount',
  title: 'Full price on the screen',
  situation:
    'A EUR 50.00 basket has a EUR 5.00 discount, yet the page shows EUR 50.00. The script runs `ready.then(showTotal)` and, on the next line, `setTimeout(applyDiscount, 10)`, where `ready` is a promise that has already fulfilled. `applyDiscount` takes 5 off `total`, and `showTotal` puts `total` on the page.',
  question: 'What change makes the page show EUR 45.00?',
  problem: {
    label: 'The promise callback shows the total before the timer has applied the discount',
    w: 24,
    h: 10.5,
    nodes: [script, promise, timer, page],
    hops: [
      { from: 'script', to: 'promise', label: 'then', note: 'The callback is queued to run as soon as the script ends.' },
      { from: 'script', to: 'timer', label: 'setTimeout', note: 'The browser starts counting 10 ms. The discount waits.' },
      { from: 'promise', to: 'page', label: 'EUR 50.00', kind: 'error', note: 'It runs first, while `total` is still 50.', set: { page: 'hot' }, tag: { page: '50.00' } },
      { at: 'timer', note: 'The discount lowers `total` to 45 later. Nothing draws the page again.', tag: { timer: 'total = 45' } },
    ],
  },
  options: [
    {
      id: 'swap-lines',
      text: 'Move the timer line above the promise line',
      correct: false,
      why: 'The order of two lines matters when both run straight away. Neither callback does: each waits in its own queue. A ready promise’s callback runs before any timer, wherever the two lines stand.',
      flow: {
        label: 'With the lines swapped the promise callback still runs first',
        w: 24,
        h: 10.5,
        nodes: [script, promise, timer, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'timer', label: 'setTimeout', note: 'This line now runs first, and only starts the clock.' },
          { from: 'script', to: 'promise', label: 'then', note: 'This line only queues its callback.' },
          { from: 'promise', to: 'page', label: 'EUR 50.00', kind: 'error', note: 'The queues are served in the same order as before.', tag: { page: '50.00' } },
          { at: 'timer', note: 'The discount again arrives after the page was drawn.', tag: { timer: 'total = 45' } },
        ],
      },
    },
    {
      id: 'zero-delay',
      text: 'Set the timer’s delay to zero milliseconds',
      correct: false,
      why: 'A smaller delay helps when a callback only needs to come sooner than other timers. Zero still means a later turn: every waiting promise callback runs first. The page is drawn before the discount.',
      flow: {
        label: 'A zero delay timer still runs after the promise callback',
        w: 24,
        h: 10.5,
        nodes: [script, promise, { ...timer, sub: 'discount, 0 ms' }, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'promise', label: 'then', note: 'The promise callback joins the line that is served first.' },
          { from: 'script', to: 'timer', label: 'delay 0', note: 'The timer is due at once, but joins the line for timers.' },
          { from: 'promise', to: 'page', label: 'EUR 50.00', kind: 'error', note: 'So the total is still shown too early.', tag: { page: '50.00' } },
          { at: 'timer', note: 'The timer runs right afterwards, too late for this drawing.', tag: { timer: 'total = 45' } },
        ],
      },
    },
    {
      id: 'show-after',
      text: 'Call `showTotal` inside the discount’s timer',
      correct: true,
      why: 'Make `showTotal()` the last line of `applyDiscount`, and delete the `ready.then` line, or EUR 50.00 can flash up first. The page is now drawn by the code that changes the total, so the order no longer depends on queues or delays. No total appears until the timer has run.',
      flow: {
        label: 'The timer applies the discount and then shows the total, so the page shows 45',
        w: 24,
        h: 10.5,
        nodes: [script, { ...promise, sub: 'removed' }, timer, { ...page, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'timer', label: 'setTimeout', note: 'Only the timer is set up now.' },
          { at: 'timer', note: 'After 10 ms `applyDiscount` takes 5 off.', tag: { timer: 'total = 45' } },
          { from: 'timer', to: 'page', label: 'EUR 45.00', kind: 'response', note: 'Its next line shows the total, which is already correct.', set: { page: 'good' }, tag: { page: '45.00' } },
        ],
      },
    },
  ],
  explainSimply:
    'You ask one friend to cross out the old price and another to read it aloud. The reader is always called first. Ask the friend with the pen to read it out once they have finished.',
  costs:
    'The discount code now has to know about the screen, and anything else that needs the final total must be started from there too. If the discount becomes a real request, return a promise and show the total when it fulfils, and decide what to show if it fails.',
  lesson: { track: 'frontend', slug: 'event-loop' },
  bottleneck: 'page',
};
