import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3.5, h: 2, kind: 'client' };
const comp: FlowNode = { id: 'comp', label: 'component', sub: 'Cart', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const state: FlowNode = { id: 'state', label: 'state', sub: 'cart and total', x: 18, y: 4, w: 5, h: 2, kind: 'cache' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 8, y: 9.5, w: 5, h: 2, kind: 'client' };

export const copiedTotal: Scenario = {
  id: 'copied-total',
  title: 'The total still charges for a removed cap',
  situation:
    'A cart holds a Mug ($8), a Cap ($12) and a Tote ($20). The shopper removes the Cap, yet the total above the Pay button stays at $40 instead of $28. The total has its own `useState`: `addItem` and `changeQuantity` update it, and `removeItem` does not.',
  question: 'Which fix keeps the total right at every moment, even after someone adds another cart button?',
  problem: {
    label: 'Removing an item changes the cart but not the separately stored total, so the screen shows the old sum',
    w: 24,
    h: 12,
    nodes: [shopper, comp, state, screen],
    hops: [
      { from: 'shop', to: 'comp', label: 'remove Cap', kind: 'event', note: 'The shopper takes the Cap out.' },
      { from: 'comp', to: 'state', label: 'setCart', kind: 'data', note: 'The cart loses the Cap. Nothing tells the total.', tag: { state: 'total still 40' } },
      { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'The page renders with two items and the stored total.' },
      { from: 'comp', to: 'screen', label: 'total $40', kind: 'error', note: 'The rows add up to $28, but the page says $40.', set: { screen: 'hot' }, tag: { screen: 'wrong total' } },
    ],
  },
  options: [
    {
      id: 'fix-handler',
      text: 'Add the missing `setTotal` call to `removeItem`',
      correct: false,
      why: 'It is a small change that fixes today’s bug, and it can be right as a quick patch. The cart and the total are still two copies. The next handler, say “Empty cart”, can forget in the same way.',
      flow: {
        label: 'Removing now updates the total, but the next new handler forgets it again',
        w: 24,
        h: 12,
        nodes: [shopper, comp, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'comp', to: 'state', label: 'setCart, setTotal', kind: 'data', note: 'Now `removeItem` updates both copies, and removing works.', tag: { state: 'total 28' } },
          { from: 'shop', to: 'comp', label: 'empty cart', kind: 'event', note: 'Later someone adds an “Empty cart” button.' },
          { from: 'comp', to: 'state', label: 'setCart([])', kind: 'data', note: 'Its author does not know about the second copy.', tag: { state: 'total still 28' } },
          { from: 'comp', to: 'screen', label: 'total $28', kind: 'error', note: 'An empty cart asks for $28.', tag: { screen: 'wrong total' } },
        ],
      },
    },
    {
      id: 'derive',
      text: 'Compute the total from `cart` during render',
      correct: true,
      why: 'Delete the total state and every `setTotal`, and add up price times quantity over `cart` in the component body. There is one copy of the facts, so no handler can forget. The API must still work out the real charge itself.',
      flow: {
        label: 'The total is added up from the cart on each render, so every change to the cart shows',
        w: 24,
        h: 12,
        nodes: [shopper, comp, { ...state, sub: 'cart only' }, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'remove Cap', kind: 'event', note: 'The shopper takes the Cap out.' },
          { from: 'comp', to: 'state', label: 'setCart', kind: 'data', note: 'Only the cart is stored.' },
          { from: 'state', to: 'comp', label: 'Mug, Tote', kind: 'data', note: 'The component renders and adds 8 and 20.' },
          { from: 'comp', to: 'screen', label: 'total $28', kind: 'response', note: 'The sum always comes from the rows on show.', set: { screen: 'good' }, tag: { screen: 'right total' } },
        ],
      },
    },
    {
      id: 'interval',
      text: 'Recalculate the total every five seconds',
      correct: false,
      why: 'A timer suits data that changes where React cannot see it, such as a price on the server that you fetch again. The cart is already in React. Even a correctly written timer leaves the total wrong for up to 5 seconds, long enough to press Pay.',
      flow: {
        label: 'A five second timer corrects the total late, so the shopper can see a wrong sum',
        w: 24,
        h: 12,
        nodes: [shopper, comp, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'comp', to: 'state', label: 'setCart', kind: 'data', note: 'The Cap leaves the cart. The total waits for the next tick.', tag: { state: 'total still 40' } },
          { from: 'comp', to: 'screen', label: 'total $40', kind: 'error', note: 'For several seconds the page shows the wrong sum.', tag: { screen: 'wrong total' } },
          { from: 'shop', to: 'comp', label: 'press Pay', kind: 'event', note: 'The shopper does not wait, and agrees to a number that is not true.' },
        ],
      },
    },
  ],
  explainSimply:
    'You keep a shopping list and, on another slip of paper, the number of things on it. Cross something off and forget the slip, and the two disagree. Throw the slip away and count the list whenever someone asks.',
  costs:
    'The sum is worked out on every render. For a cart that is trivial; for a heavy calculation, measure it and then consider `useMemo`.',
  lesson: { track: 'frameworks', slug: 'state-props' },
  bottleneck: 'screen',
};
