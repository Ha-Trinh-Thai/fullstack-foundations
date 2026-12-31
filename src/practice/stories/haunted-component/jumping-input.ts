import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3.5, h: 2, kind: 'client' };
const list: FlowNode = { id: 'comp', label: 'component', sub: 'CartList', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const state: FlowNode = { id: 'state', label: 'row state', sub: 'gift notes', x: 18, y: 1, w: 5, h: 2, kind: 'cache' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 18, y: 7.5, w: 5, h: 2, kind: 'client' };

export const jumpingInput: Scenario = {
  id: 'jumping-input',
  title: 'The gift note moves to another product',
  situation:
    'The cart lists a Mug, a Cap and a Tote, one row per product, and each row keeps its gift note in its own `useState`. A shopper types a note on the Cap, then removes the Mug, and the note now sits on the Tote. The rows are written as `<CartRow key={index} product={product} />`.',
  question: 'How do you stop notes from wandering?',
  problem: {
    label: 'After the first row is removed, the note stays at position 1, where the Tote now is',
    w: 24,
    h: 10.5,
    nodes: [shopper, list, state, screen],
    hops: [
      { at: 'state', note: 'The shopper types “for Sam” on the Cap. The row with key 1 stores that text.', tag: { state: 'key 1: note' } },
      { from: 'shop', to: 'comp', label: 'remove Mug', kind: 'event', note: 'The first product leaves the cart.' },
      { from: 'comp', to: 'state', label: 'keys 0 and 1', kind: 'data', note: 'Two rows remain, numbered 0 and 1. React keeps the state for each number and drops number 2.' },
      { from: 'comp', to: 'screen', label: 'Cap, then Tote', kind: 'data', note: 'Key 0 now shows the Cap, and key 1 shows the Tote.' },
      { from: 'state', to: 'screen', label: 'note at key 1', kind: 'error', note: 'The text stayed with the number, so it appears beside the Tote.', set: { screen: 'hot' }, tag: { screen: 'wrong row' } },
    ],
  },
  options: [
    {
      id: 'random-key',
      text: 'Give each row a random key on every render',
      correct: false,
      why: 'A changed key is a fair way to reset a component on purpose. A random one changes each time the list renders, so React throws away every row and builds new, empty ones. No note moves, because every note is gone.',
      flow: {
        label: 'Random keys make React replace every row, which empties all the notes',
        w: 24,
        h: 10.5,
        nodes: [shopper, list, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'remove Mug', kind: 'event', note: 'The list renders and draws new random keys.' },
          { from: 'comp', to: 'state', label: 'all keys new', kind: 'error', note: 'No key matches an old one, so React discards every row and its state.', set: { state: 'down' }, tag: { state: 'notes erased' } },
          { from: 'comp', to: 'screen', label: 'empty rows', kind: 'error', note: 'The Cap and the Tote appear with blank notes.', tag: { screen: 'note lost' } },
        ],
      },
    },
    {
      id: 'product-id',
      text: 'Use the product’s id as each row’s key',
      correct: true,
      why: 'The key now names the product, not the position, so the Cap’s row and its note move up together. This works because each product has one row. If the same product could fill two rows, use an id for the cart line.',
      flow: {
        label: 'Rows keyed by product id move together with their notes',
        w: 24,
        h: 10.5,
        nodes: [shopper, list, state, { ...screen, tone: 'hot' }],
        hops: [
          { at: 'state', note: 'The Cap has id 2, so its row stores the note under key 2.', tag: { state: 'key 2: note' } },
          { from: 'shop', to: 'comp', label: 'remove Mug', kind: 'event', note: 'The Mug has id 1.' },
          { from: 'comp', to: 'state', label: 'keys 2 and 3', kind: 'data', note: 'React drops only the row with key 1. The other rows keep their state.' },
          { from: 'comp', to: 'screen', label: 'Cap, then Tote', kind: 'data', note: 'The Cap moves to the top.' },
          { from: 'state', to: 'screen', label: 'note on Cap', kind: 'response', note: 'Its note comes with it.', set: { screen: 'good' }, tag: { screen: 'right row' } },
        ],
      },
    },
    {
      id: 'memo-row',
      text: 'Wrap the row component in React’s `memo`',
      correct: false,
      why: '`memo` can skip a slow render when a row receives the same props. It does not decide which state belongs to which row: the key does. The row with key 1 gets the Tote as its product, renders again and keeps the note.',
      flow: {
        label: 'A memoised row still keeps its state by key, so the note ends up beside the Tote',
        w: 24,
        h: 10.5,
        nodes: [shopper, list, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'remove Mug', kind: 'event', note: 'The list renders with two products.' },
          { from: 'comp', to: 'screen', label: 'new products', kind: 'data', note: 'Both remaining rows receive a different product, so `memo` lets them render.' },
          { from: 'state', to: 'screen', label: 'note at key 1', kind: 'error', note: 'Key 1 still owns the text, and key 1 now shows the Tote.', tag: { screen: 'wrong row' } },
        ],
      },
    },
  ],
  explainSimply:
    'Coats hang on numbered hooks, and a note is pinned to hook 2. When the first person leaves, everyone’s coat moves up one hook, but the note stays put. Pin the note to the coat instead of the hook.',
  costs:
    'Every row needs a stable, unique id from your data. The note still lives only in the row, so it is lost if the shopper leaves the cart page or reloads. To keep it, store it with the cart.',
  lesson: { track: 'frameworks', slug: 'component-model' },
  bottleneck: 'screen',
};
