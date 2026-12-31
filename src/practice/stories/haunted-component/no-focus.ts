import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3.5, h: 2, kind: 'client' };
const handler: FlowNode = { id: 'comp', label: 'click handler', sub: 'Add a note', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const ref: FlowNode = { id: 'ref', label: 'ref', sub: 'noteRef', x: 17.5, y: 4, w: 5, h: 2, kind: 'cache' };
const field: FlowNode = { id: 'field', label: 'note field', x: 8, y: 9.5, w: 5, h: 2, kind: 'client' };

export const noFocus: Scenario = {
  id: 'no-focus',
  title: 'The note box waits for a second click',
  situation:
    '“Add a note” runs `setShowNote(true)` and then, on the next line, `noteRef.current.focus()`. The text field with `ref={noteRef}` exists only while `showNote` is true. The field appears without the cursor in it, and the console says “Cannot read properties of null”.',
  question: 'How do you get the cursor into the field on the first click?',
  problem: {
    label: 'The handler asks for focus before React has put the field on the page, so the ref is still empty',
    w: 24,
    h: 12,
    nodes: [shopper, handler, ref, field],
    hops: [
      { from: 'shop', to: 'comp', label: 'click', kind: 'event', note: 'The shopper presses “Add a note”.' },
      { at: 'comp', note: '`setShowNote(true)` only asks for a render. The next line runs first.' },
      { from: 'comp', to: 'ref', label: 'focus()', kind: 'error', note: 'No field has been built yet, so the ref holds nothing.', set: { ref: 'hot' }, tag: { ref: 'null' } },
      { at: 'field', note: 'React renders afterwards and the field appears, but no one asks for focus again.', set: { field: 'hot' }, tag: { field: 'no cursor' } },
    ],
  },
  options: [
    {
      id: 'in-effect',
      text: 'Focus the field in an effect once it shows',
      correct: true,
      why: 'In an effect with `[showNote]`, call `noteRef.current?.focus()` when `showNote` is true, and remove the call from the handler. Effects run after React has put the field on the page and filled the ref. The effect also runs if the box is already open when the page first appears.',
      flow: {
        label: 'The effect runs after the field is on the page, so the ref is filled and focus lands',
        w: 24,
        h: 12,
        nodes: [shopper, handler, ref, { ...field, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'click', kind: 'event', note: 'The handler only sets the state.' },
          { from: 'comp', to: 'field', label: 'render', kind: 'data', note: 'React renders and adds the field to the page.' },
          { from: 'field', to: 'ref', label: 'node', kind: 'data', note: 'It then stores the new element in the ref.', tag: { ref: 'the field' } },
          { from: 'ref', to: 'field', label: 'effect: focus', kind: 'response', note: 'The effect runs next and finds it.', set: { field: 'good' }, tag: { field: 'cursor in' } },
        ],
      },
    },
    {
      id: 'optional',
      text: 'Call `noteRef.current?.focus()` instead',
      correct: false,
      why: 'The `?.` is right when skipping the call is acceptable, for example if the element may already be gone. Here the call is the point: the error goes away, and so does any focus.',
      flow: {
        label: 'The empty ref makes the call do nothing, so the error is gone and the cursor is still missing',
        w: 24,
        h: 12,
        nodes: [shopper, handler, ref, { ...field, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'click', kind: 'event', note: 'The state is set as before.' },
          { from: 'comp', to: 'ref', label: '?.focus()', note: 'The ref is empty, so the call is skipped without a word.', tag: { ref: 'null' } },
          { at: 'field', note: 'The field appears a moment later, without the cursor.', tag: { field: 'no cursor' } },
        ],
      },
    },
    {
      id: 'call-first',
      text: 'Move `focus()` above the `setShowNote` line',
      correct: false,
      why: 'Order matters when one line changes something the next one reads at once. Calling a setter does not change the page on the spot, and before the click there was no field at all. The `focus()` line now throws first, so the state is never set.',
      flow: {
        label: 'Focus is asked of an empty ref and throws, so the line that shows the field never runs',
        w: 24,
        h: 12,
        nodes: [shopper, handler, ref, { ...field, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'comp', label: 'click', kind: 'event', note: 'The shopper presses the button.' },
          { from: 'comp', to: 'ref', label: 'focus()', kind: 'error', note: 'There is no field, so this line throws.', set: { ref: 'hot' }, tag: { ref: 'null' } },
          { at: 'field', note: 'The handler stopped, so now the field does not even appear.', set: { field: 'down' }, tag: { field: 'not shown' } },
        ],
      },
    },
  ],
  explainSimply:
    'You ask for a chair and, in the same breath, try to sit on it before anyone has brought it. Trying to sit sooner does not help. Wait until the chair is there, then sit.',
  costs:
    'The focus now happens in a different place from the click, which is harder to follow. If something else can set `showNote`, such as a saved note, the effect takes focus then too, so check that you want that.',
  lesson: { track: 'frameworks', slug: 'refs-dom' },
  bottleneck: 'field',
};
