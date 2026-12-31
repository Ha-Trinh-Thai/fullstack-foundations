import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3.5, h: 2, kind: 'client' };
const comp: FlowNode = { id: 'comp', label: 'component', sub: 'CartPage', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const slots: FlowNode = { id: 'slots', label: 'hook slots', sub: 'kept by React', x: 17.5, y: 4, w: 5, h: 2, kind: 'cache' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 8, y: 9.5, w: 5, h: 2, kind: 'client' };

export const missingHook: Scenario = {
  id: 'missing-hook',
  title: 'Removing the last item breaks the page',
  situation:
    '`CartPage` calls `useState` for a gift note, then returns `<EmptyCart />` if there are no items, and below that line calls `useState` for a coupon code. It works until the shopper removes the last item; then the page crashes and the console says “Rendered fewer hooks than expected”.',
  question: 'How do you make the empty cart show without a crash?',
  problem: {
    label: 'With items the page calls two hooks, with none it returns after one, and React stops with an error',
    w: 24,
    h: 12,
    nodes: [shopper, comp, slots, screen],
    hops: [
      { from: 'comp', to: 'slots', label: '2 calls', note: 'With one item left, the render calls both `useState` lines.', tag: { slots: 'note, coupon' } },
      { from: 'shop', to: 'comp', label: 'remove item', kind: 'event', note: 'The shopper takes out the last item.' },
      { from: 'comp', to: 'slots', label: '1 call', kind: 'error', note: 'This render returns early, so the coupon line is not reached.', set: { slots: 'hot' }, tag: { slots: '1 of 2 used' } },
      { from: 'comp', to: 'screen', label: 'throws', kind: 'error', note: 'React counts fewer hooks than last time and throws.', set: { screen: 'down' }, tag: { screen: 'crashed' } },
    ],
  },
  options: [
    {
      id: 'wrap-if',
      text: 'Put the same `if` around that `useState`',
      correct: false,
      why: 'An `if` is fine around what you render, or inside an effect. Around a hook it does the same harm as the early return: the empty cart still makes one call where the last render made two.',
      flow: {
        label: 'The condition still skips the second hook on the empty render, so React throws as before',
        w: 24,
        h: 12,
        nodes: [shopper, comp, slots, { ...screen, tone: 'down' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'remove item', kind: 'event', note: 'The last item leaves the cart.' },
          { from: 'comp', to: 'slots', label: '1 call', kind: 'error', note: 'The condition is false, so the second hook is skipped.', set: { slots: 'hot' }, tag: { slots: '1 of 2 used' } },
          { from: 'comp', to: 'screen', label: 'throws', kind: 'error', note: 'The count still differs between renders.', tag: { screen: 'crashed' } },
        ],
      },
    },
    {
      id: 'boundary',
      text: 'Catch the error with an error boundary',
      correct: false,
      why: 'A boundary is worth having, so that one broken part does not blank the whole app. It only swaps in a fallback message. The shopper who emptied the cart sees “Something went wrong” instead of the empty cart.',
      flow: {
        label: 'The boundary shows a fallback message, but the page still throws and the empty cart never appears',
        w: 24,
        h: 12,
        nodes: [shopper, comp, slots, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'remove item', kind: 'event', note: 'The last item leaves the cart.' },
          { from: 'comp', to: 'slots', label: '1 call', kind: 'error', note: 'The hooks are counted as before.', set: { slots: 'hot' } },
          { from: 'comp', to: 'screen', label: 'fallback', kind: 'error', note: 'The boundary replaces the broken page with a message.', tag: { screen: 'sorry message' } },
        ],
      },
    },
    {
      id: 'hooks-first',
      text: 'Call every hook before the early return',
      correct: true,
      why: 'Move the coupon `useState` up, next to the gift note, and leave the `return <EmptyCart />` below both. Every render then makes the same calls in the same order. Turn on the `rules-of-hooks` lint rule to catch the next one.',
      flow: {
        label: 'Both hooks run on every render, so the early return is safe and the empty cart shows',
        w: 24,
        h: 12,
        nodes: [shopper, comp, slots, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'remove item', kind: 'event', note: 'The last item leaves the cart.' },
          { from: 'comp', to: 'slots', label: '2 calls', note: 'Both hooks run before the component reaches the `if`.', set: { slots: 'good' }, tag: { slots: 'note, coupon' } },
          { from: 'comp', to: 'screen', label: 'EmptyCart', kind: 'response', note: 'Only the returned screen differs.', set: { screen: 'good' }, tag: { screen: 'cart is empty' } },
        ],
      },
    },
  ],
  explainSimply:
    'A waiter remembers your orders only by the order you say them: first the drink, second the meal. Skip one on some visits and the count no longer matches. Say the whole list every time, then decide what to eat.',
  costs:
    'Some hooks now run when their result is not used, so their code must cope with an empty cart. In a long component, moving them up can take some reshuffling.',
  lesson: { track: 'frameworks', slug: 'hooks-rules' },
  bottleneck: 'screen',
};
