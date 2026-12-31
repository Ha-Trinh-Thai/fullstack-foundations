import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'script', sub: 'price list', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const loop: FlowNode = { id: 'loop', label: 'loop', sub: '40,000 rows', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'worker' };
const screen: FlowNode = { id: 'screen', label: 'screen', sub: 'spinner', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const frozenSpinner: Scenario = {
  id: 'frozen-spinner',
  title: 'The spinner nobody sees',
  situation:
    'A button builds a price list: the script shows a spinner, loops over 40,000 rows at about 0.1 ms each, then hides the spinner. Shoppers see the page freeze for 4 s and never see the spinner. The loop waits for nothing and only works with data already on the page.',
  question: 'How do you get the spinner to appear while the rows are built?',
  problem: {
    label: 'The loop keeps the page busy, so the screen is not drawn until the spinner is hidden again',
    w: 24,
    h: 10.5,
    nodes: [script, loop, screen],
    hops: [
      { from: 'script', to: 'screen', label: 'spinner on', note: 'The page is changed, but not drawn yet.' },
      { from: 'script', to: 'loop', label: 'start', note: 'The script goes straight on into the loop.' },
      { at: 'loop', note: 'For 4 s the one thread is busy, so the browser cannot draw.', set: { screen: 'hot' }, tag: { screen: 'frozen' } },
      { from: 'loop', to: 'screen', label: 'spinner off', kind: 'error', note: 'By the time the browser can draw, the spinner is already off.', tag: { screen: 'never seen' } },
    ],
  },
  options: [
    {
      id: 'async-fn',
      text: 'Make the function with the loop `async`',
      correct: false,
      why: '`async` helps when a function has something to `await`. With no `await` inside, it runs from start to end as before, and only its result is wrapped in a promise.',
      flow: {
        label: 'An async function without await still runs in one go and blocks drawing',
        w: 24,
        h: 10.5,
        nodes: [script, { ...loop, sub: 'async' }, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'screen', label: 'spinner on', note: 'The change waits to be drawn.' },
          { from: 'script', to: 'loop', label: 'call', note: 'Calling the function runs its body at once.' },
          { at: 'loop', note: 'Nothing inside it pauses, so the thread stays busy for 4 s.', tag: { screen: 'frozen' } },
          { from: 'loop', to: 'screen', label: 'spinner off', kind: 'error', note: 'The spinner is hidden before it was ever drawn.', tag: { screen: 'never seen' } },
        ],
      },
    },
    {
      id: 'slices',
      text: 'Run the loop in slices with timer breaks',
      correct: true,
      why: 'Handle 500 rows, about 50 ms, then call `setTimeout` to do the next 500, and hide the spinner after the last. Between these tasks the browser can draw and answer clicks. A promise that has already fulfilled would not do as the break, because its callback runs before any drawing.',
      flow: {
        label: 'Between short slices the browser draws, so the spinner is visible until the list is ready',
        w: 24,
        h: 10.5,
        nodes: [script, loop, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'screen', label: 'spinner on', note: 'The page is changed as before.' },
          { from: 'script', to: 'loop', label: '500 rows', note: 'One slice takes about 50 ms, then the code ends.' },
          { at: 'screen', note: 'In the break the browser gets a chance to draw the spinner.', tag: { screen: 'spinning' } },
          { at: 'loop', note: 'The timers run 80 slices in all, a little over 4 s.', tag: { loop: '80 slices' } },
          { from: 'loop', to: 'screen', label: 'list ready', kind: 'response', note: 'The last slice hides the spinner and shows the list.', set: { screen: 'good' }, tag: { screen: 'list shown' } },
        ],
      },
    },
    {
      id: 'show-again',
      text: 'Show the spinner again on every pass of it',
      correct: false,
      why: 'Setting it again would help if other code were hiding the spinner. Here it is already switched on. The browser has no chance to draw while the loop runs, however often you ask.',
      flow: {
        label: 'Switching the spinner on again and again draws nothing while the loop runs',
        w: 24,
        h: 10.5,
        nodes: [script, loop, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'loop', label: 'start', note: 'The loop now also sets the spinner on each row.' },
          { from: 'loop', to: 'screen', label: 'on, on, on', note: 'The page is changed 40,000 times and never drawn.', tag: { screen: 'frozen' } },
          { from: 'loop', to: 'screen', label: 'spinner off', kind: 'error', note: 'The first drawing comes after it is hidden.', tag: { screen: 'never seen' } },
        ],
      },
    },
  ],
  explainSimply:
    'A cook who never looks up cannot tell the guests that food is coming. Cooking one tray at a time leaves a moment between trays to speak to them.',
  costs:
    'Anything that needs the finished list must now wait for the last slice, and clicks can run in between, so disable the button to stop a second build. A Web Worker is another way, if the work can be moved off the page.',
  lesson: { track: 'frontend', slug: 'event-loop' },
  bottleneck: 'screen',
};
