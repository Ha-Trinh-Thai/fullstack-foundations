import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 3.5, h: 2, kind: 'client' };
const card: FlowNode = { id: 'card', label: 'product card', sub: '320 px tall', x: 8, y: 4, w: 5, h: 2, kind: 'plain' };
const box: FlowNode = { id: 'box', label: 'size guide', sub: '480 px tall', x: 17.5, y: 4, w: 5, h: 2, kind: 'pattern' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 8, y: 9.5, w: 5, h: 2, kind: 'client' };

export const halfDialog: Scenario = {
  id: 'half-dialog',
  title: 'Half a size guide',
  situation:
    'The “Size guide” dialog opens cut off at the bottom edge of its product card, so its Close button cannot be seen. The card is 320 px tall with `overflow: hidden` to round the photo corners; the dialog is a 480 px `div` inside it, placed with `position: absolute` 40 px from the top. Cards sit in a grid, and some guides are longer than this one.',
  question: 'How do you show the whole guide, whatever its length?',
  problem: {
    label: 'The dialog is a child of the card, and the card hides everything that reaches past its edge',
    w: 24,
    h: 12,
    nodes: [shopper, card, box, screen],
    hops: [
      { from: 'shop', to: 'card', label: 'size guide', kind: 'event', note: 'The shopper presses the link on the card.' },
      { from: 'card', to: 'box', label: 'render', kind: 'data', note: 'The dialog is built inside the card’s own element.' },
      { at: 'card', note: 'The card clips whatever sticks out: only 280 px of the 480 are left.', tag: { card: 'overflow hidden' } },
      { from: 'box', to: 'screen', label: '280 of 480 px', kind: 'error', note: 'The last 200 px, with the Close button, are missing.', set: { screen: 'hot' }, tag: { screen: 'cut off' } },
    ],
  },
  options: [
    {
      id: 'z-index',
      text: 'Give the dialog a `z-index` of 9999',
      correct: false,
      why: '`z-index` decides which of two overlapping things is painted on top, so it helps when something covers the dialog. It does not undo `overflow: hidden`: the card still cuts its own child at the edge.',
      flow: {
        label: 'A higher stacking order changes nothing about the clipping at the card edge',
        w: 24,
        h: 12,
        nodes: [shopper, card, box, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'card', to: 'box', label: 'z-index 9999', kind: 'data', note: 'The dialog moves to the front of its layer.' },
          { at: 'card', note: 'Its parent is still the card, and the card still clips it.' },
          { from: 'box', to: 'screen', label: '280 of 480 px', kind: 'error', note: 'The same part is missing.', tag: { screen: 'cut off' } },
        ],
      },
    },
    {
      id: 'portal',
      text: 'Portal the dialog out to `document.body`',
      correct: true,
      why: '`createPortal` keeps the dialog in the card’s React code but builds its DOM under `body`, past the card’s clipping. Restyle it, for example `position: fixed` with a scroll for long guides. Its clicks still reach the card’s handlers, and a portal adds no focus or Escape handling; a `<dialog>` opened with `showModal()` gives you those.',
      flow: {
        label: 'The portal puts the dialog under the body in the page, so the card can no longer clip it',
        w: 24,
        h: 12,
        nodes: [shopper, card, box, { ...screen, tone: 'hot' }, { id: 'body', label: 'body', sub: 'of the page', x: 17.5, y: 9.5, w: 5, h: 2 }],
        hops: [
          { from: 'card', to: 'box', label: 'createPortal', kind: 'data', note: 'The card still decides when the guide shows.' },
          { from: 'box', to: 'body', label: 'DOM under body', note: 'Its element is no longer inside the card, so the card’s overflow does not apply.' },
          { from: 'body', to: 'screen', label: '480 of 480 px', kind: 'response', note: 'The whole guide and its Close button show.', set: { screen: 'good' }, tag: { screen: 'all visible' } },
        ],
      },
    },
    {
      id: 'tall-card',
      text: 'Make the card tall enough to hold the box',
      correct: false,
      why: 'A taller card does show this dialog. But every card in the grid needs 200 px of extra blank space, even with the guide closed, and the next longer guide is cut again.',
      flow: {
        label: 'A taller card fits this guide, leaves a gap in every card and still cuts a longer guide',
        w: 24,
        h: 12,
        nodes: [shopper, { ...card, sub: '520 px tall' }, box, { ...screen, tone: 'hot' }],
        hops: [
          { at: 'card', note: 'The card grows so that 40 plus 480 px fit.', tag: { card: '200 px blank' } },
          { from: 'box', to: 'screen', label: '480 px', kind: 'data', note: 'This guide now fits, with blank space in every card.' },
          { from: 'box', to: 'screen', label: 'longer guide', kind: 'error', note: 'A 600 px guide loses its last 120 px.', tag: { screen: 'cut off' } },
        ],
      },
    },
  ],
  explainSimply:
    'You unfold a large map inside a small picture frame, and the frame hides the edges. Pushing the map to the front of the frame does not help. Take it out and lay it on the table, while you still decide when to unfold it.',
  costs:
    'The dialog no longer picks up styles written for things inside the card, and you must place it yourself. If the app renders pages on a server, create the portal only after it has mounted in the browser.',
  lesson: { track: 'frameworks', slug: 'portals-dialogs' },
  bottleneck: 'screen',
};
