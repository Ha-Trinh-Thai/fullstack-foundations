import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 9.5, w: 3.5, h: 2, kind: 'client' };
const form: FlowNode = { id: 'comp', label: 'component', sub: 'GiftForm', x: 8, y: 5, w: 5, h: 2, kind: 'plain' };
const state: FlowNode = { id: 'state', label: 'state', sub: 'letters typed', x: 8, y: 0.5, w: 5, h: 2, kind: 'cache' };
const field: FlowNode = { id: 'field', label: 'text box', sub: 'MessageBox', x: 17.5, y: 5, w: 5, h: 2, kind: 'pattern' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 17.5, y: 9.5, w: 5, h: 2, kind: 'client' };

export const forgetfulField: Scenario = {
  id: 'forgetful-field',
  title: 'The gift message eats every letter',
  situation:
    'A shopper types in the gift message box, and after each letter the box is empty and no longer has the cursor, while the counter below climbs: 1, 2, 3. `GiftForm` keeps that count of typed letters in state and draws the box with `<MessageBox />`, a component declared in the body of `GiftForm`. It holds a `<textarea>` with no `value` prop, whose `onChange` adds one to the count.',
  question: 'What do you change so the text and cursor stay put?',
  problem: {
    label: 'Each letter renders the form, which makes a new MessageBox type, so React replaces the text box',
    w: 24,
    h: 12,
    nodes: [shopper, form, state, field, screen],
    hops: [
      { from: 'shop', to: 'field', label: 'types H', kind: 'event', note: 'One letter goes into the text box.' },
      { from: 'field', to: 'state', label: 'count 1', note: 'The change handler adds one to the count.', tag: { state: '1 letter' } },
      { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'The form runs again, and creates a new `MessageBox` function.' },
      { from: 'comp', to: 'field', label: 'new type', kind: 'error', note: 'React sees a different component here, so it removes the old box and builds another.', set: { field: 'hot' }, tag: { field: 'remounted' } },
      { from: 'field', to: 'screen', label: 'empty box', kind: 'error', note: 'The new box has no text and no cursor.', set: { screen: 'hot' }, tag: { screen: 'letter gone' } },
    ],
  },
  options: [
    {
      id: 'declare-outside',
      text: 'Declare `MessageBox` outside `GiftForm`',
      correct: true,
      why: 'It is then one function for the life of the app, so React keeps the same box from render to render. Pass what it used from the form, such as the change handler, as props. Do the same for any other component declared inside a component.',
      flow: {
        label: 'With one lasting MessageBox type, React keeps the text box and its contents',
        w: 24,
        h: 12,
        nodes: [shopper, form, state, field, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'field', label: 'types H', kind: 'event', note: 'One letter goes into the box.' },
          { from: 'field', to: 'state', label: 'count 1', note: 'The count is stored as before.', tag: { state: '1 letter' } },
          { from: 'comp', to: 'field', label: 'same type', kind: 'data', note: 'The same component at the same position, so React keeps it.', set: { field: 'good' }, tag: { field: 'kept' } },
          { from: 'field', to: 'screen', label: 'H stays', kind: 'response', note: 'The letter and the cursor stay where they were.', set: { screen: 'good' }, tag: { screen: 'typing works' } },
        ],
      },
    },
    {
      id: 'fixed-key',
      text: 'Give `MessageBox` the same `key` every time',
      correct: false,
      why: 'A steady key lets React match list items, and changing a key resets a component. React keeps state only when both key and type match. Here the type is a new function on each render.',
      flow: {
        label: 'The key matches but the type does not, so React still replaces the box',
        w: 24,
        h: 12,
        nodes: [shopper, form, state, field, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'state', to: 'comp', label: 'render', kind: 'event', note: 'The form renders after the letter.' },
          { from: 'comp', to: 'field', label: 'new type', kind: 'error', note: 'The key is equal, but the function is not the one from before.', set: { field: 'hot' }, tag: { field: 'remounted' } },
          { from: 'field', to: 'screen', label: 'empty box', kind: 'error', note: 'The letter is lost again.', tag: { screen: 'letter gone' } },
        ],
      },
    },
    {
      id: 'memo-inner',
      text: 'Wrap the inner `MessageBox` in `memo`',
      correct: false,
      why: '`memo` can skip a render of a component that React keeps and whose props are unchanged. Written inside `GiftForm`, the `memo` call also makes a new component on each render, so there is nothing old to compare with.',
      flow: {
        label: 'Each render wraps a new function in a new memo component, so the box is still replaced',
        w: 24,
        h: 12,
        nodes: [shopper, form, state, field, { ...screen, tone: 'hot' }],
        hops: [
          { at: 'comp', note: 'The body runs and calls `memo` again, giving a brand new component.' },
          { from: 'comp', to: 'field', label: 'new type', kind: 'error', note: 'React removes the old box before any props could be compared.', set: { field: 'hot' }, tag: { field: 'remounted' } },
          { from: 'field', to: 'screen', label: 'empty box', kind: 'error', note: 'Typing is as broken as before.', tag: { screen: 'letter gone' } },
        ],
      },
    },
  ],
  explainSimply:
    'Each time you write a letter on a card, someone throws the card away and hands you a fresh one that looks the same. They do it because the card’s maker changes every time. Keep one maker, and you keep your card.',
  costs:
    'The box can no longer reach into the form’s variables, so each thing it needs becomes a prop. The text still lives only in the box, so to send it with the order, store it in state or read it on submit.',
  lesson: { track: 'frameworks', slug: 'rendering' },
  bottleneck: 'screen',
};
