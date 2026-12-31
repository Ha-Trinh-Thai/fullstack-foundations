import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: '360 px phone', x: 0.3, y: 6.5, w: 3.4, h: 2, kind: 'client' };
const grid: FlowNode = { id: 'grid', label: 'product grid', sub: 'related items', x: 9.5, y: 3, w: 4.4, h: 2, kind: 'client' };
const screen: FlowNode = { id: 'screen', label: 'screen', sub: '360 px wide', x: 19, y: 3, w: 4.4, h: 2, kind: 'client' };

export const sidewaysPhone: Scenario = {
  id: 'sideways-phone',
  title: 'The page slides left and right',
  situation:
    'On a 360 px phone the product page scrolls sideways, and most of the related products sit off screen. Their grid is set to `grid-template-columns: repeat(4, 300px)` with 16 px gaps. The viewport meta tag is already in place.',
  question: 'What do you change so every product fits the phone?',
  problem: {
    label: 'Four fixed columns make the grid far wider than the phone, so the page scrolls sideways',
    w: 24,
    h: 9,
    nodes: [shopper, grid, screen],
    hops: [
      { from: 'shop', to: 'grid', label: 'open page', note: 'The shopper opens a product on a phone.' },
      { at: 'grid', note: 'Four columns of 300 px and three gaps make 1,248 px, whatever the screen.', set: { grid: 'hot' }, tag: { grid: '1,248 px wide' } },
      { from: 'grid', to: 'screen', label: 'too wide', kind: 'error', note: 'The screen is 360 px, so only the first column or so is visible.', tag: { screen: 'overflows' } },
      { from: 'screen', to: 'shop', label: 'swipe sideways', kind: 'error', note: 'The shopper has to drag the page about to see the rest.', tag: { shop: 'gives up' } },
    ],
  },
  options: [
    {
      id: 'hide-overflow',
      text: 'Hide what sticks out with `overflow-x: hidden`',
      correct: false,
      why: 'Hiding overflow is fine for decoration that is meant to run off the edge. Here the part that sticks out is products. The sideways scroll goes, and so does any way to reach them.',
      flow: {
        label: 'The sideways scroll is gone, but the columns beyond the edge can no longer be reached',
        w: 24,
        h: 9,
        nodes: [shopper, { ...grid, tone: 'hot' }, screen],
        hops: [
          { at: 'grid', note: 'The grid is as wide as before.', tag: { grid: '1,248 px wide' } },
          { from: 'grid', to: 'screen', label: 'cut at 360 px', kind: 'data', note: 'Everything past the edge is clipped.', tag: { screen: 'clipped' } },
          { from: 'screen', to: 'shop', label: 'missing items', kind: 'error', note: 'The other products have simply vanished for this shopper.', tag: { shop: 'cannot see' } },
        ],
      },
    },
    {
      id: 'fit-columns',
      text: 'Let the grid fit as many columns as have room',
      correct: true,
      why: 'Use `repeat(auto-fit, minmax(220px, 1fr))`: each column is at least 220 px and they share the spare space. A 360 px phone gets one column, and two appear from 456 px of grid width. It needs no media query. A slot narrower than 220 px would still overflow, and other fixed widths on the page need their own fix.',
      flow: {
        label: 'The grid counts how many columns fit, so the phone gets one column and no sideways scroll',
        w: 24,
        h: 9,
        nodes: [shopper, { ...grid, tone: 'hot' }, screen],
        hops: [
          { from: 'shop', to: 'grid', label: 'open page', note: 'The same phone opens the same page.' },
          { at: 'grid', note: 'Two columns would need 456 px, so the grid uses one and stretches it to the space there is.', tag: { grid: '1 column' } },
          { from: 'grid', to: 'screen', label: 'fits', kind: 'response', note: 'Nothing is wider than the screen.', set: { grid: 'good' }, tag: { screen: 'fits' } },
          { from: 'screen', to: 'shop', label: 'scroll down', kind: 'response', note: 'The shopper sees every product by scrolling the usual way.', tag: { shop: 'sees all' } },
        ],
      },
    },
    {
      id: 'fluid-photos',
      text: 'Give the photos `max-width: 100%`',
      correct: false,
      why: 'This stops a large photo spilling out of its column, and every responsive page should have it. The columns here are fixed at 300 px, so the photos already have to fit 300 px. The grid stays just as wide.',
      flow: {
        label: 'The photos fit inside their columns, but the four columns are still 300 pixels each',
        w: 24,
        h: 9,
        nodes: [shopper, { ...grid, tone: 'hot' }, screen],
        hops: [
          { at: 'grid', note: 'Each photo now stays within its column.', tag: { grid: 'photos fit' } },
          { from: 'grid', to: 'screen', label: 'still 1,248 px', kind: 'error', note: 'The column sizes were never set by the photos.', tag: { screen: 'overflows' } },
          { from: 'screen', to: 'shop', label: 'swipe sideways', kind: 'error', note: 'The shopper sees no difference.', tag: { shop: 'gives up' } },
        ],
      },
    },
  ],
  explainSimply:
    'Four fixed 300 cm sofas will not go into a small room, whatever you do to the cushions. Buy seats that can be set side by side as the room allows: one in a small room, several in a hall.',
  costs:
    'You no longer choose the number of columns: a wide screen may fit more or fewer than the design showed, and a single product can stretch very wide with `auto-fit`. Check several widths, and serve photos large enough for the widest column.',
  lesson: { track: 'frontend', slug: 'responsive-design' },
  bottleneck: 'grid',
};
