import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 5, w: 3.5, h: 2, kind: 'client' };
const page: FlowNode = { id: 'comp', label: 'component', sub: 'ShopPage', x: 8, y: 5, w: 5, h: 2, kind: 'plain' };
const state: FlowNode = { id: 'state', label: 'state', sub: 'of ShopPage', x: 8, y: 0.5, w: 5, h: 2, kind: 'cache' };
const cards: FlowNode = { id: 'cards', label: 'cards', sub: '200 products', x: 17, y: 5, w: 5, h: 2, kind: 'plain' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 17, y: 9.5, w: 5, h: 2, kind: 'client' };

export const slowKeys: Scenario = {
  id: 'slow-keys',
  title: 'Typing a discount code feels sticky',
  situation:
    'Letters appear late in the discount code box. `ShopPage` holds the text in `useState` and also returns 200 product cards, and the Profiler shows about 90 ms of rendering for each key. Only the box and its Apply button use the text, nothing is wrapped in `memo`, and the app does not use the React Compiler.',
  question: 'What do you change to make typing quick again?',
  problem: {
    label: 'Every key press changes state in the page, which renders all 200 product cards before the letter shows',
    w: 24,
    h: 12,
    nodes: [shopper, page, state, cards, screen],
    hops: [
      { from: 'shop', to: 'comp', label: 'key press', kind: 'event', note: 'The shopper types one letter.' },
      { from: 'comp', to: 'state', label: 'setCode', note: 'The new text goes into state that belongs to the page.' },
      { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'The page’s own state changed, so the page renders.' },
      { from: 'comp', to: 'cards', label: 'render all', note: 'A parent that renders also renders what it returns: all 200 cards.', set: { cards: 'hot' } },
      { from: 'cards', to: 'screen', label: '90 ms later', kind: 'error', note: 'Only then does the letter show.', set: { screen: 'hot' }, tag: { screen: 'typing lags' } },
    ],
  },
  options: [
    {
      id: 'context',
      text: 'Keep the state on the page, share it by context',
      correct: false,
      why: 'Context saves passing a value down through many layers. But the state is still in `ShopPage`, so each letter renders the page and everything it returns, cards included.',
      flow: {
        label: 'The page still owns the text, so sharing it by context leaves every card rendering',
        w: 24,
        h: 12,
        nodes: [shopper, page, state, cards, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'key press', kind: 'event', note: 'One letter arrives.' },
          { from: 'comp', to: 'state', label: 'setCode', note: 'It is stored in the same place as before.' },
          { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'The page renders, then hands the new text to the context.' },
          { from: 'comp', to: 'cards', label: 'render all', note: 'The cards never read the context. They render because their parent did.', set: { cards: 'hot' } },
          { from: 'cards', to: 'screen', label: 'still 90 ms', kind: 'error', note: 'Typing is as slow as before.', tag: { screen: 'typing lags' } },
        ],
      },
    },
    {
      id: 'callback',
      text: 'Wrap the field’s change handler in `useCallback`',
      correct: false,
      why: '`useCallback` pays off when something compares the function, such as a `memo` component or a dependency list. Nothing here does. The state still changes in `ShopPage`, so the cards still render.',
      flow: {
        label: 'The handler stays the same function, but the page state still changes and renders every card',
        w: 24,
        h: 12,
        nodes: [shopper, page, state, cards, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'key press', kind: 'event', note: 'The handler is now the same function on every render.' },
          { from: 'comp', to: 'state', label: 'setCode', note: 'It does the same job: change the page’s state.' },
          { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'So the page renders, as before.' },
          { from: 'comp', to: 'cards', label: 'render all', note: 'No card compares props before rendering.', set: { cards: 'hot' } },
          { from: 'cards', to: 'screen', label: 'still 90 ms', kind: 'error', note: 'The letter is just as late.', tag: { screen: 'typing lags' } },
        ],
      },
    },
    {
      id: 'move-down',
      text: 'Move the field and its state into a component',
      correct: true,
      why: 'Put the box, its Apply button and the `useState` into a small `DiscountField` that `ShopPage` renders. A letter then changes only the field’s state, so only the field renders. The cards are as slow as before when the page itself renders.',
      flow: {
        label: 'A small field component owns the text, so a key press renders the field and leaves the cards alone',
        w: 24,
        h: 12,
        nodes: [shopper, page, state, { ...cards, tone: 'good' }, { ...screen, tone: 'hot' }, { id: 'field', label: 'field', sub: 'DiscountField', x: 8, y: 9.5, w: 5, h: 2, kind: 'pattern' }],
        hops: [
          { from: 'shop', to: 'field', label: 'key press', kind: 'event', note: 'The letter goes to the small component.' },
          { at: 'field', note: 'It stores the text in its own state and renders only itself.', tag: { field: 'own state', state: 'no text here' } },
          { from: 'field', to: 'screen', label: 'letter shows', kind: 'response', note: 'There are no cards in this render, so it is quick.', set: { screen: 'good' }, tag: { screen: 'quick typing' } },
          { at: 'cards', note: 'The 200 cards were not called at all.', tag: { cards: 'not rendered' } },
        ],
      },
    },
  ],
  explainSimply:
    'Every time you jot a letter on a sticky note, the whole shop rearranges its 200 shelves before you may write the next one. Give the note to someone at a small desk, so writing on it disturbs nobody.',
  costs:
    'The page no longer knows the text as it is typed, so the field must hand it over, for example when Apply is pressed. If the page has to keep the text, `memo` on the cards can skip them while their props stay the same. If the cards must react to each letter, neither helps.',
  lesson: { track: 'frameworks', slug: 'memoization' },
  bottleneck: 'screen',
};
