import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const user: FlowNode = { id: 'user', label: 'shopper', x: 0.5, y: 4, w: 5, h: 2, kind: 'client' };
const button: FlowNode = { id: 'button', label: 'Delete button', x: 9.5, y: 1, w: 5, h: 2, kind: 'plain' };
const card: FlowNode = { id: 'card', label: 'card', sub: 'around it', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'pattern' };
const page: FlowNode = { id: 'page', label: 'screen', x: 18.5, y: 4, w: 5, h: 2, kind: 'client' };

export const cardOpens: Scenario = {
  id: 'card-opens',
  title: 'Deleted, then shown anyway',
  situation:
    'On the saved-items list each card is a `div` whose `click` listener opens the product, and inside it a Delete button has its own `click` listener that removes the item. A click on Delete removes the item and then opens its product page as well. A click anywhere else on a card must still open it.',
  question: 'What change makes Delete only delete?',
  problem: {
    label: 'The click on the button travels up to the card, whose listener opens the product',
    w: 24,
    h: 10.5,
    nodes: [user, button, card, page],
    hops: [
      { from: 'user', to: 'button', label: 'click', note: 'The button’s listener runs first and removes the item.', tag: { button: 'removed' } },
      { from: 'button', to: 'card', label: 'bubbles', kind: 'event', note: 'The same click then travels up to the elements around the button.' },
      { from: 'card', to: 'page', label: 'open product', kind: 'error', note: 'The card hears a click and does what it always does.', set: { page: 'hot' }, tag: { page: 'product page' } },
    ],
  },
  options: [
    {
      id: 'prevent',
      text: 'Call `preventDefault` in Delete’s listener',
      correct: false,
      why: '`preventDefault` cancels the browser’s own action, such as following a link or sending a form. Opening the product is your own listener, not a browser action. The click still travels up to it.',
      flow: {
        label: 'Cancelling the default action does not stop the click from reaching the card',
        w: 24,
        h: 10.5,
        nodes: [user, button, card, { ...page, tone: 'hot' }],
        hops: [
          { from: 'user', to: 'button', label: 'click', note: 'The item is removed and the default is cancelled. This button had none.' },
          { from: 'button', to: 'card', label: 'bubbles', kind: 'event', note: 'Cancelling does not end the journey of the event.' },
          { from: 'card', to: 'page', label: 'open product', kind: 'error', note: 'The product still opens.', tag: { page: 'product page' } },
        ],
      },
    },
    {
      id: 'order',
      text: 'Add Delete’s listener before the card’s',
      correct: false,
      why: 'The order of adding matters for listeners on the same element. These two sit on different elements. A click reaches the button before the card around it, however they were added.',
      flow: {
        label: 'Adding the listeners in another order leaves the path of the click unchanged',
        w: 24,
        h: 10.5,
        nodes: [user, button, card, { ...page, tone: 'hot' }],
        hops: [
          { from: 'user', to: 'button', label: 'click', note: 'The button still hears the click first, as it did before.' },
          { from: 'button', to: 'card', label: 'bubbles', kind: 'event', note: 'The card is next on the path, whenever its listener was added.' },
          { from: 'card', to: 'page', label: 'open product', kind: 'error', note: 'Nothing has changed for the shopper.', tag: { page: 'product page' } },
        ],
      },
    },
    {
      id: 'ignore',
      text: 'Let the card skip clicks that hit a button',
      correct: true,
      why: 'Start the card’s listener with `if (event.target.closest(\'button\')) return;`. `closest` also covers a click on an icon inside the button. The click still travels on, so listeners higher up, such as analytics, keep hearing it.',
      flow: {
        label: 'The card sees that the click began on a button and does nothing',
        w: 24,
        h: 10.5,
        nodes: [user, button, card, { ...page, tone: 'hot' }],
        hops: [
          { from: 'user', to: 'button', label: 'click', note: 'The item is removed.', tag: { button: 'removed' } },
          { from: 'button', to: 'card', label: 'bubbles', kind: 'event', note: 'The click still reaches the card.' },
          { at: 'card', note: 'The target is inside a button, so the listener returns early.', tag: { card: 'skipped' } },
          { at: 'page', note: 'The shopper stays on the list.', set: { page: 'good' }, tag: { page: 'saved list' } },
        ],
      },
    },
  ],
  explainSimply:
    'Ringing the bell of one flat also lights a lamp for the whole house. Instead of cutting the wire, teach the lamp to stay off when it was a flat’s bell that rang.',
  costs:
    'The card’s listener has to know which things inside it have jobs of their own; a link added later would need to join the check. Calling `stopPropagation` in Delete would also work, but then nothing above the button hears the click.',
  lesson: { track: 'frontend', slug: 'events' },
  bottleneck: 'page',
};
