import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 1, w: 3.5, h: 2, kind: 'client' };
const provider: FlowNode = { id: 'comp', label: 'provider', sub: 'AppProvider', x: 8, y: 1, w: 5, h: 2, kind: 'plain' };
const context: FlowNode = { id: 'ctx', label: 'context', sub: 'theme, user, cart', x: 17.5, y: 1, w: 5, h: 2, kind: 'cache' };
const badge: FlowNode = { id: 'badge', label: 'cart badge', x: 8, y: 7.5, w: 5, h: 2, kind: 'plain' };
const themed: FlowNode = { id: 'themed', label: '300 components', sub: 'read the theme', x: 17.5, y: 7.5, w: 5, h: 2, kind: 'plain' };

export const everyoneRenders: Scenario = {
  id: 'everyone-renders',
  title: 'One cap in the cart, 300 redraws',
  situation:
    'Each “Add to cart” takes about 80 ms, and the Profiler shows 300 buttons and labels rendering, though they use only the theme. `AppProvider`, which receives the app as `children`, shares `{ theme, user, cart }` through one context. Only the cart badge and the cart panel use the cart.',
  question: 'How do you stop cart changes from rendering the 300?',
  problem: {
    label: 'A cart change makes a new context value, and every component that reads the context renders',
    w: 24,
    h: 10.5,
    nodes: [shopper, provider, context, badge, themed],
    hops: [
      { from: 'shop', to: 'comp', label: 'add Cap', kind: 'event', note: 'The shopper presses the button.' },
      { from: 'comp', to: 'ctx', label: 'new value', kind: 'data', note: 'The cart changed, so the shared object is a new one.' },
      { from: 'ctx', to: 'badge', label: 'render', kind: 'event', note: 'The badge needs this: it shows the count.' },
      { from: 'ctx', to: 'themed', label: 'render 300', kind: 'error', note: 'These read the same context, so they render too, though their theme is unchanged.', set: { themed: 'hot' }, tag: { themed: '80 ms' } },
    ],
  },
  options: [
    {
      id: 'memo-readers',
      text: 'Wrap the 300 components in `memo`',
      correct: false,
      why: '`memo` helps when a parent renders and a child’s props have not changed. It cannot block a context the component reads itself: a new value still renders it.',
      flow: {
        label: 'Memo compares props only, so the context change still renders all 300',
        w: 24,
        h: 10.5,
        nodes: [shopper, provider, context, badge, { ...themed, tone: 'hot' }],
        hops: [
          { from: 'comp', to: 'ctx', label: 'new value', kind: 'data', note: 'The cart changes as before.' },
          { at: 'themed', note: 'Their props are equal, so `memo` sees no reason to render.' },
          { from: 'ctx', to: 'themed', label: 'render 300', kind: 'error', note: 'The context they read has changed, and that renders them anyway.', tag: { themed: '80 ms' } },
        ],
      },
    },
    {
      id: 'memo-value',
      text: 'Wrap the context value in `useMemo`',
      correct: false,
      why: 'This stops renders caused by a new object when nothing inside it changed, so it is good practice. Here the cart really changes, and it has to be in the dependency list, so the value is new on every add.',
      flow: {
        label: 'The cart is one of the dependencies, so each add still builds a new value',
        w: 24,
        h: 10.5,
        nodes: [shopper, provider, context, badge, { ...themed, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'add Cap', kind: 'event', note: 'The cart changes.' },
          { from: 'comp', to: 'ctx', label: 'new value', kind: 'data', note: '`useMemo` rebuilds the object because `cart` differs.' },
          { from: 'ctx', to: 'themed', label: 'render 300', kind: 'error', note: 'Every reader renders, as before.', tag: { themed: '80 ms' } },
        ],
      },
    },
    {
      id: 'split',
      text: 'Give the cart a context of its own',
      correct: true,
      why: 'Put `cart` in a `CartContext` and leave theme and user in the first one, wrapped in `useMemo` so that object stays the same while you shop. Because the app arrives as `children`, a cart change now renders only the cart’s readers. They still all render on every change.',
      flow: {
        label: 'With the cart in its own context, a cart change reaches the badge and leaves the 300 alone',
        w: 24,
        h: 10.5,
        nodes: [shopper, provider, { ...context, sub: 'theme, user' }, badge, { ...themed, tone: 'hot' }, { id: 'cart', label: 'cart context', x: 0.3, y: 7.5, w: 4.5, h: 2, kind: 'cache' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'add Cap', kind: 'event', note: 'The shopper presses the button.' },
          { from: 'comp', to: 'cart', label: 'new cart', kind: 'data', note: 'Only the cart’s context gets a new value.' },
          { from: 'cart', to: 'badge', label: 'render', kind: 'response', note: 'The badge and the panel read this one.' },
          { at: 'themed', note: 'Their context still holds the same object, so none of them renders.', set: { themed: 'good' }, tag: { themed: 'not rendered' } },
        ],
      },
    },
  ],
  explainSimply:
    'The whole office is on one mailing list for both the lunch menu and the till count, so every sale pings everyone. Make a second list for the till, joined only by those who need it.',
  costs:
    'There are two providers to keep, and each component must read the right one. If the cart gets many readers that each need one part of it, a store with selectors may serve better.',
  lesson: { track: 'frameworks', slug: 'state-management' },
  bottleneck: 'themed',
};
