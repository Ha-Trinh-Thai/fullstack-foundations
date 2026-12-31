import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API server', x: 0.5, y: 4, kind: 'server' };
const like: FlowNode = { id: 'like', label: 'You may also like', sub: 'search team', x: 9, y: 4, w: 5, kind: 'client' };
const page: FlowNode = { id: 'page', label: 'product page', sub: 'in the browser', x: 18.5, y: 4, w: 5, kind: 'client' };

export const blankPage: Scenario = {
  id: 'blank-page',
  title: 'One photo, no page',
  situation:
    'The search team’s “You may also like” part sits on the product page, which the product team owns. Its code loads and the API answers, but one suggested product has no photo, and the part throws an error while React is drawing it. The whole product page turns white.',
  question: 'How do you stop one team’s bug from taking the whole page with it?',
  problem: {
    label: 'The suggestions part throws while it is drawn, and React removes the whole page',
    w: 24,
    h: 8,
    nodes: [api, like, page],
    hops: [
      { from: 'api', to: 'like', label: '4 products', kind: 'response', note: 'The answer arrives normally. One product has no photo.' },
      { at: 'like', note: 'The part reads the missing photo while drawing and throws.', set: { like: 'down' }, tag: { like: 'throws' } },
      { from: 'like', to: 'page', label: 'uncaught error', kind: 'error', note: 'Nothing on the way up catches it.' },
      { at: 'page', note: 'React removes everything, including the price and the “Add to cart” button.', set: { page: 'down' }, tag: { page: 'all white' } },
    ],
  },
  options: [
    {
      id: 'placeholder',
      text: 'Show a loading placeholder around it until the part is ready to draw',
      correct: false,
      why: 'A placeholder (`Suspense` in React) is right while code or data is still on its way. It covers waiting, not failing. Here everything has arrived, and the error passes straight through it.',
      flow: {
        label: 'A loading placeholder surrounds the part, and the error still removes the page',
        w: 24,
        h: 8,
        nodes: [api, like, page],
        hops: [
          { from: 'api', to: 'like', label: '4 products', kind: 'response', note: 'While this is on the way, the placeholder shows.', tag: { like: 'placeholder' } },
          { at: 'like', note: 'The data is here, so the part draws and throws as before.', set: { like: 'down' }, tag: { like: 'throws' } },
          { from: 'like', to: 'page', label: 'uncaught error', kind: 'error', note: 'A loading placeholder does not catch errors.' },
          { at: 'page', note: 'The page goes white again.', set: { page: 'down' }, tag: { page: 'all white' } },
        ],
      },
    },
    {
      id: 'error-boundary',
      text: 'Wrap each team’s part so an error shows a short message in its place',
      correct: true,
      why: 'React calls this wrapper an error boundary: it catches errors thrown while anything inside it is drawn, and shows a fallback there. The rest of the page stays usable. It does not fix the photo bug, and it does not catch errors in click handlers or in your own async code.',
      flow: {
        label: 'An error boundary around the part shows a message there, and the page stays',
        w: 24,
        h: 8,
        nodes: [api, like, { ...page, tone: 'down' }],
        hops: [
          { at: 'like', note: 'The product page now has a boundary around each team’s part.', tag: { like: 'wrapped' } },
          { from: 'api', to: 'like', label: '4 products', kind: 'response', note: 'The same product without a photo arrives.' },
          { at: 'like', note: 'The part throws, and its boundary catches the error.', set: { like: 'down' }, tag: { like: 'unavailable' } },
          { from: 'like', to: 'page', label: 'short fallback', kind: 'response', note: 'Only that area shows a message. Report the error, so the search team can fix it.' },
          { at: 'page', note: 'Price, photos and “Add to cart” keep working.', set: { page: 'good' }, tag: { page: 'page works' } },
        ],
      },
    },
    {
      id: 'try-catch',
      text: 'Put a `try` and `catch` around the tag that places it on the page',
      correct: false,
      why: '`try` and `catch` work for code that runs right there, such as a call inside a click handler. A tag like `<Suggestions />` only describes what to draw. React runs the part later, after the `try` block has finished, so the `catch` never sees the error.',
      flow: {
        label: 'The try block finishes before React draws the part, so the error is not caught',
        w: 24,
        h: 8,
        nodes: [api, like, page],
        hops: [
          { at: 'page', note: 'The `try` block creates the tag and finishes. Nothing has failed yet.', tag: { page: 'try done' } },
          { from: 'api', to: 'like', label: '4 products', kind: 'response', note: 'The product without a photo arrives.' },
          { at: 'like', note: 'React now draws the part, outside that `try`, and it throws.', set: { like: 'down' }, tag: { like: 'throws' } },
          { from: 'like', to: 'page', label: 'uncaught error', kind: 'error', note: 'The page goes white, as before.', set: { page: 'down' }, tag: { page: 'all white' } },
        ],
      },
    },
  ],
  explainSimply:
    'When one kitchen appliance develops a fault, a separate fuse cuts off only that appliance. Without it the whole house goes dark. The appliance still needs repairing.',
  costs:
    'Each part needs its own fallback to design. A broken part now fails quietly, so without error reporting nobody may notice for a long time.',
  lesson: { track: 'frameworks', slug: 'suspense-errors' },
  bottleneck: 'page',
};
