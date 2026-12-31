import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'screen reader', x: 0.3, y: 6.5, w: 3.4, h: 2, kind: 'client' };
const form: FlowNode = { id: 'form', label: 'order form', sub: 'checks the input', x: 9.5, y: 3, w: 4.4, h: 2, kind: 'client' };
const reader: FlowNode = { id: 'reader', label: 'screen reader', sub: 'what is spoken', x: 19, y: 3, w: 4.4, h: 2, kind: 'client' };

export const silentError: Scenario = {
  id: 'silent-error',
  title: 'The order button seems dead',
  situation:
    'A blind shopper writes that pressing “Place order” does nothing. The form has found that the postcode is missing a digit, and all it does is turn that field’s border red. Focus stays on the button.',
  question: 'How do you let this shopper know what to fix?',
  problem: {
    label: 'The form refuses the order by changing a colour, so the screen reader has nothing to say',
    w: 24,
    h: 9,
    nodes: [shopper, form, reader],
    hops: [
      { from: 'shop', to: 'form', label: 'Place order', note: 'The shopper presses the button.' },
      { at: 'form', note: 'The check fails and the postcode border turns red. No text on the page changes.', tag: { form: 'red border' } },
      { from: 'form', to: 'reader', label: 'nothing to read', kind: 'error', note: 'A colour is not part of what a screen reader reads out.', set: { reader: 'down' }, tag: { reader: 'silent' } },
      { from: 'reader', to: 'shop', label: 'silence', kind: 'error', note: 'The shopper cannot tell whether the order went through.', tag: { shop: 'presses again' } },
    ],
  },
  options: [
    {
      id: 'written-error',
      text: 'Write the error, link it to the field, announce it',
      correct: true,
      why: 'Put an empty `<p id="postcode-error" role="status">` by the field when the page loads, and point the field’s `aria-describedby` at it. On failure, set `aria-invalid="true"` and write “Postcode needs 5 digits” into the paragraph. The change is announced, sighted shoppers read the same words, and the field repeats them on focus. Remove both marks once it is fixed, and try it with a real screen reader.',
      flow: {
        label: 'The form writes the reason into a live region tied to the field, and the screen reader speaks it',
        w: 24,
        h: 9,
        nodes: [shopper, form, { ...reader, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'form', label: 'Place order', note: 'The shopper presses the same button.' },
          { at: 'form', note: 'The form writes the reason into the waiting paragraph and marks the field as wrong.', tag: { form: 'text added' } },
          { from: 'form', to: 'reader', label: '"needs 5 digits"', kind: 'data', note: 'A status region that was already on the page reports its new text.', set: { reader: 'good' }, tag: { reader: 'speaks' } },
          { from: 'reader', to: 'shop', label: 'spoken', kind: 'response', note: 'The shopper hears what is wrong and where.', tag: { shop: 'knows why' } },
          { from: 'shop', to: 'form', label: 'back to field', note: 'Tabbing back to the field, they hear the same message again.', tag: { form: 'ready to fix' } },
        ],
      },
    },
    {
      id: 'stronger-red',
      text: 'Give the border a stronger red and twice the width',
      correct: false,
      why: 'A bolder border helps sighted people who find a thin red line hard to see, and contrast is worth fixing. It still says nothing about the reason, and it changes only the pixels. A screen reader gets no more than before.',
      flow: {
        label: 'The border is easier to see, but the screen reader still has nothing to read',
        w: 24,
        h: 9,
        nodes: [shopper, form, { ...reader, tone: 'down' }],
        hops: [
          { from: 'shop', to: 'form', label: 'Place order', note: 'The shopper presses the button.' },
          { at: 'form', note: 'The border is now thick and bright.', tag: { form: 'bold border' } },
          { from: 'form', to: 'reader', label: 'nothing to read', kind: 'error', note: 'No words have changed, so nothing is announced.', tag: { reader: 'silent', shop: 'presses again' } },
        ],
      },
    },
    {
      id: 'invalid-only',
      text: 'Add `aria-invalid="true"` to the field',
      correct: false,
      why: 'This is a good state to set, and a screen reader reports the field as invalid when the shopper reaches it. But focus is on the button, so they are unlikely to hear anything at the moment of pressing. Even on the field, “invalid” does not say what to change.',
      flow: {
        label: 'The field is marked invalid, but the shopper stays on the button and hears nothing',
        w: 24,
        h: 9,
        nodes: [shopper, form, { ...reader, tone: 'down' }],
        hops: [
          { from: 'shop', to: 'form', label: 'Place order', note: 'The shopper presses the button.' },
          { at: 'form', note: 'The field is now marked as invalid, but focus does not move there.', tag: { form: 'marked invalid' } },
          { from: 'form', to: 'reader', label: 'no announcement', kind: 'error', note: 'A state on a field elsewhere is not read out by itself.', tag: { reader: 'silent', shop: 'presses again' } },
        ],
      },
    },
  ],
  explainSimply:
    'A shop assistant who only points silently at your form is no help if you cannot see the finger. Saying “your postcode is one digit short” tells everyone what to do, whether they are looking or not.',
  costs:
    'Every check now needs a clear sentence, and code that adds and removes it in step with the field. With several wrong fields you must decide what to announce, for example a short count and then focus on the first one. If the shopper presses again with the same mistake, unchanged text may not be read out, so clear it before each check.',
  lesson: { track: 'frontend', slug: 'aria-basics' },
  bottleneck: 'reader',
};
