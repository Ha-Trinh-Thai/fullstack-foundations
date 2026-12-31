import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3.5, h: 2, kind: 'client' };
const comp: FlowNode = { id: 'comp', label: 'component', sub: 'App', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const state: FlowNode = { id: 'state', label: 'state', sub: 'cart', x: 18, y: 4, w: 5, h: 2, kind: 'cache' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 8, y: 9.5, w: 5, h: 2, kind: 'client' };

export const unchangedCart: Scenario = {
  id: 'unchanged-cart',
  title: 'The cart badge ignores the button',
  situation:
    'A shopper with 2 items presses “Add to cart” and the badge still says 2. The handler runs `cart.push(item)` and then `setCart(cart)`. A log shows that the array holds 3 items.',
  question: 'How do you make the badge follow the cart?',
  problem: {
    label: 'The handler changes the array React already holds and hands it back, so React sees no change',
    w: 24,
    h: 12,
    nodes: [shopper, comp, state, screen],
    hops: [
      { from: 'shop', to: 'comp', label: 'add to cart', kind: 'event', note: 'The shopper presses the button.' },
      { from: 'comp', to: 'state', label: 'push(item)', kind: 'data', note: 'The item goes into the array that state already holds.', tag: { state: '3 items' } },
      { from: 'comp', to: 'state', label: 'setCart(cart)', note: 'The setter receives that very array.' },
      { at: 'state', note: 'React compares old and new with `Object.is`. They are one array, so it does not render again.', tag: { state: 'same array' } },
      { at: 'screen', note: 'The badge keeps what it last drew.', set: { screen: 'hot' }, tag: { screen: 'badge says 2' } },
    ],
  },
  options: [
    {
      id: 'new-array',
      text: 'Give `setCart` a new array holding the item',
      correct: true,
      why: '`setCart([...cart, item])` hands React a different array, so it renders and the badge says 3. Delete the `push`. The form `setCart((c) => [...c, item])` is safer still, because two quick additions cannot overwrite each other.',
      flow: {
        label: 'A copy with the extra item is a different array, so React renders and the badge updates',
        w: 24,
        h: 12,
        nodes: [shopper, comp, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'add to cart', kind: 'event', note: 'The shopper presses the button.' },
          { from: 'comp', to: 'state', label: '[...cart, item]', kind: 'data', note: 'The old array is left alone. A new one holds all 3 items.', tag: { state: 'new array' } },
          { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'The two arrays differ, so React renders.' },
          { from: 'comp', to: 'screen', label: 'badge: 3', kind: 'response', note: 'The badge shows the new count.', set: { screen: 'good' }, tag: { screen: 'badge says 3' } },
        ],
      },
    },
    {
      id: 'set-twice',
      text: 'Call `setCart(cart)` twice after the `push`',
      correct: false,
      why: 'Calling a setter twice helps when each call describes a further change, as two updater functions do. Both of these calls hand over the array React already has. It finds no change the first time, and none the second.',
      flow: {
        label: 'Both calls hand over the same array, so React finds no change either time',
        w: 24,
        h: 12,
        nodes: [shopper, comp, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'comp', to: 'state', label: 'setCart(cart)', note: 'The first call passes the pushed array.', tag: { state: 'same array' } },
          { from: 'comp', to: 'state', label: 'setCart(cart)', note: 'The second call passes it again.' },
          { at: 'state', note: 'Same identity both times. What is inside the array is never compared.' },
          { at: 'screen', note: 'The badge has not moved.', tag: { screen: 'badge says 2' } },
        ],
      },
    },
    {
      id: 'in-effect',
      text: 'Keep the `push`, call `setCart(cart)` in an effect',
      correct: false,
      why: 'Effects are for syncing with things outside React, and they run after a render. The `push` is not a state change, so no render follows the click and the effect does not run. If something else renders later, the badge may catch up by chance, but the effect still has only the same array to hand over.',
      flow: {
        label: 'The push causes no render, so the effect that calls setCart does not run and the badge stays behind',
        w: 24,
        h: 12,
        nodes: [shopper, comp, state, { ...screen, tone: 'hot' }, { id: 'effect', label: 'effect', sub: 'calls setCart', x: 18, y: 9.5, w: 5, h: 2, kind: 'pattern' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'add to cart', kind: 'event', note: 'The shopper presses the button.' },
          { from: 'comp', to: 'state', label: 'push(item)', kind: 'data', note: 'The handler now only pushes. React is not told about it.', tag: { state: 'same array' } },
          { at: 'effect', note: 'An effect waits for a render. The `push` did not cause one.', tag: { effect: 'not run' } },
          { at: 'screen', note: 'The badge keeps what it last drew.', tag: { screen: 'badge says 2' } },
        ],
      },
    },
  ],
  explainSimply:
    'A guard only checks whether you hand in a different folder, not what is inside it. Slip a page into the old folder and hand it back, and the guard says nothing is new. Hand in a fresh folder with all the pages.',
  costs:
    'Every change to the cart now has to build a new array, and a new object for any item you edit. It is more to type, and someone can still slip in a `push`, so reviews have to watch for it.',
  lesson: { track: 'frameworks', slug: 'state-props' },
  bottleneck: 'screen',
};
