import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const button: FlowNode = { id: 'button', label: 'Add button', sub: 'in quick view', x: 9.5, y: 3, w: 4.4, h: 2, kind: 'client' };
const basket: FlowNode = { id: 'basket', label: 'basket', sub: 'in the page', x: 19, y: 3, w: 4.4, h: 2 };

export const threeInBasket: Scenario = {
  id: 'three-in-basket',
  title: 'One click, three mugs',
  situation:
    'A shopper opens a mug’s quick view, closes it, opens it again, closes it, opens it a third time and clicks “Add” once: three mugs land in the basket. The quick view and its button stay in the page and are only shown and hidden. Every opening runs `addButton.addEventListener(\'click\', () => add(product))`.',
  question: 'How do you make one click add one mug, every time?',
  problem: {
    label: 'Each opening of the quick view attaches another click function to the same button',
    w: 24,
    h: 8,
    nodes: [shopper, button, basket],
    hops: [
      { from: 'shop', to: 'button', label: 'open, close', note: 'The first opening attaches a function to the button. Closing only hides the panel.', tag: { button: '1 function' } },
      { from: 'shop', to: 'button', label: 'open, close, open', note: 'Each further opening attaches a new function, and the old ones stay.', set: { button: 'hot' }, tag: { button: '3 functions' } },
      { from: 'shop', to: 'button', label: 'click once', note: 'All three functions hear the single click.' },
      { from: 'button', to: 'basket', label: 'add, add, add', kind: 'error', note: 'Each one adds a mug.', tag: { basket: '3 mugs' } },
    ],
  },
  options: [
    {
      id: 'once-option',
      text: 'Add the listener with `{ once: true }`',
      correct: false,
      why: '`once` removes a listener after it has run, which suits a button that should work a single time. Listeners from openings without a click have not run, so they pile up and all fire together. And after that click, the button does nothing until the next opening.',
      flow: {
        label: 'Unused one-time listeners still pile up, so the first click runs all three',
        w: 24,
        h: 8,
        nodes: [shopper, { ...button, tone: 'hot' }, basket],
        hops: [
          { from: 'shop', to: 'button', label: 'open 3 times', note: 'No click happens on the first two openings, so nothing is used up.', tag: { button: '3 waiting' } },
          { from: 'shop', to: 'button', label: 'click once', note: 'All three run for the first time.' },
          { from: 'button', to: 'basket', label: 'add, add, add', kind: 'error', note: 'Then all three are removed, but the mugs are already in.', tag: { basket: '3 mugs', button: 'none left' } },
        ],
      },
    },
    {
      id: 'remove-on-close',
      text: 'Remove the listener when the quick view closes',
      correct: true,
      why: 'Make an `AbortController` at each opening, pass its `signal` to `addEventListener`, and call `abort()` on close. Do it for every way of closing, including Esc and a click outside. If another product can open without a close, abort before adding the new one.',
      flow: {
        label: 'Closing the quick view takes its function off the button, so only one is ever attached',
        w: 24,
        h: 8,
        nodes: [shopper, { ...button, tone: 'hot' }, basket],
        hops: [
          { from: 'shop', to: 'button', label: 'open', note: 'One function is attached, along with a signal that can remove it.', tag: { button: '1 function' } },
          { from: 'shop', to: 'button', label: 'close', note: 'Closing calls `abort()`, which takes that function off.', tag: { button: '0 functions' } },
          { from: 'shop', to: 'button', label: 'open again', note: 'However often this repeats, there is never more than one.', tag: { button: '1 function' } },
          { from: 'shop', to: 'button', label: 'click once', note: 'Only the current function hears it.' },
          { from: 'button', to: 'basket', label: 'add once', kind: 'response', note: 'One click gives one mug.', set: { button: 'good' }, tag: { basket: '1 mug' } },
        ],
      },
    },
    {
      id: 'stop-propagation',
      text: 'Call `stopPropagation()` in the click handler',
      correct: false,
      why: '`stopPropagation` stops an event travelling on to other elements, such as a card around the button that also reacts to clicks. The three functions are all on the button itself, and it does not stop those. All three still run.',
      flow: {
        label: 'Stopping propagation keeps the click from parents, but all functions on the button still run',
        w: 24,
        h: 8,
        nodes: [shopper, { ...button, tone: 'hot' }, basket],
        hops: [
          { from: 'shop', to: 'button', label: 'click once', note: 'Three functions are attached after three openings.', tag: { button: '3 functions' } },
          { at: 'button', note: 'The first one stops the click from bubbling up. Its neighbours on the same button still run.', tag: { button: 'no bubbling' } },
          { from: 'button', to: 'basket', label: 'add, add, add', kind: 'error', note: 'The basket gets the same three mugs.', tag: { basket: '3 mugs' } },
        ],
      },
    },
  ],
  explainSimply:
    'Each time you visit the counter you ask one more friend to shout your order when you nod. Nod once after three visits and three friends shout, so three coffees arrive. Send each friend home when you leave the counter.',
  costs:
    'Opening and closing are now a pair that must stay in step, and a forgotten way of closing brings the bug back. Attaching one listener when the page is set up, which reads the current product, avoids that pairing but needs the product kept somewhere.',
  lesson: { track: 'frontend', slug: 'events' },
  bottleneck: 'button',
};
