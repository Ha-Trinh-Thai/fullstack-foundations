import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'script', x: 0.5, y: 1, w: 5, h: 2, kind: 'plain' };
const timer: FlowNode = { id: 'timer', label: 'timer', sub: '2 seconds', x: 9.5, y: 1, w: 5, h: 2, kind: 'queue' };
const cart: FlowNode = { id: 'cart', label: 'cart', sub: 'items, save', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'cache' };
const api: FlowNode = { id: 'api', label: 'API', sub: 'stores the cart', x: 18.5, y: 4, w: 5, h: 2, kind: 'server' };

export const lostCart: Scenario = {
  id: 'lost-cart',
  title: 'Saved by hand, lost by clock',
  situation:
    'The cart is one object literal, `{ items, save() { … } }`, and must be saved 2 seconds after a change, so the script runs `setTimeout(cart.save, 2000)`. The `save` method sends `this.items` to the API after reading `this.items.length`, and the Save button, which runs `cart.save()`, works. When the timer fires, the console shows a TypeError about reading `length`, and nothing reaches the API.',
  question: 'How do you make the delayed save work, still 2 seconds later?',
  problem: {
    label: 'The timer receives the bare function, calls it without the cart, and the save fails',
    w: 24,
    h: 10.5,
    nodes: [script, timer, cart, api],
    hops: [
      { from: 'script', to: 'timer', label: 'cart.save', note: 'Only the function is handed over. The cart does not travel with it.' },
      { at: 'timer', note: 'After 2 seconds the browser calls the function with `this` set to the window.', tag: { timer: 'this = window' } },
      { from: 'timer', to: 'cart', label: 'no link', kind: 'error', note: '`this.items` is looked up on the window, not on the cart. There is nothing there.', set: { cart: 'hot' }, tag: { cart: 'not used' } },
      { at: 'api', note: 'Reading `length` throws before anything is sent.', set: { api: 'hot' }, tag: { api: 'no save' } },
    ],
  },
  options: [
    {
      id: 'wrapper',
      text: 'Pass `() => cart.save()` to the timer',
      correct: true,
      why: 'The timer now calls a small arrow function, and that function calls `cart.save()` with the cart before the dot, so `this` is the cart. `cart.save.bind(cart)` would do the job too. Each change still starts its own timer, so several quick changes send several saves.',
      flow: {
        label: 'The timer runs a wrapper that calls save on the cart, and the cart reaches the API',
        w: 24,
        h: 10.5,
        nodes: [script, timer, cart, { ...api, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'timer', label: '() => ...', note: 'The timer gets a new function that knows which object to use.' },
          { from: 'timer', to: 'cart', label: 'cart.save()', note: 'Two seconds later the wrapper makes an ordinary method call.', tag: { cart: 'this = cart' } },
          { from: 'cart', to: 'api', label: 'items', kind: 'data', note: 'The method finds its items and sends them.' },
          { from: 'api', to: 'cart', label: 'saved', kind: 'response', note: 'The cart is stored after the wait, as planned.', set: { api: 'good' }, tag: { api: 'stored' } },
        ],
      },
    },
    {
      id: 'call-now',
      text: 'Pass `cart.save()` to the timer instead',
      correct: false,
      why: 'Writing the brackets is right when you want the save to happen now, as in the button. Here it runs at once, and the timer receives what it returns, which is nothing. The 2 second wait is gone, and nothing is saved when it ends.',
      flow: {
        label: 'The save runs immediately and the timer is left with nothing to do',
        w: 24,
        h: 10.5,
        nodes: [script, timer, cart, { ...api, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'cart', label: 'cart.save()', note: 'The brackets call the method while the line is being read.' },
          { from: 'cart', to: 'api', label: 'items now', kind: 'data', note: 'The cart is sent before any waiting has happened.', tag: { api: 'too early' } },
          { from: 'script', to: 'timer', label: 'undefined', kind: 'error', note: '`save` returns nothing, so that is all the timer gets.', tag: { timer: 'no function' } },
          { at: 'timer', note: 'Two seconds pass and nothing runs. The save did not wait, which is what you asked for.' },
        ],
      },
    },
    {
      id: 'arrow-method',
      text: 'Make `save` an arrow function inside `cart`',
      correct: false,
      why: 'Arrow functions are a good fit for callbacks written inside a method, because they keep the surrounding `this`. An arrow written as the method takes `this` from around the object, not the cart itself. The timer still fails, and now the button fails too.',
      flow: {
        label: 'The arrow method takes this from outside the cart, so both the timer and the button fail',
        w: 24,
        h: 10.5,
        nodes: [script, timer, { ...cart, sub: 'arrow save' }, { ...api, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'timer', label: 'cart.save', note: 'The timer gets the arrow function.' },
          { from: 'timer', to: 'cart', label: 'no link', kind: 'error', note: 'No kind of call can give an arrow a different `this`.', set: { cart: 'hot' }, tag: { cart: 'not used' } },
          { from: 'script', to: 'cart', label: 'button: save()', kind: 'error', note: 'Even with the cart before the dot, the arrow ignores it.', tag: { cart: 'button broken' } },
          { at: 'api', note: 'Now neither way of saving reaches the server.', tag: { api: 'no save' } },
        ],
      },
    },
  ],
  explainSimply:
    'You tear the line “water my plants” off your note and hand it to a neighbour. Without the rest of the note they do not know whose plants. Hand them a note that says “go to flat 4 and water the plants there”.',
  costs:
    'The wrapper looks up `cart` only when it runs, so if the variable points at a different cart by then, that one is saved. Every place that hands a method to someone else needs the same care. In a class, an arrow function written as a field would work too.',
  lesson: { track: 'frontend', slug: 'this-prototypes' },
  bottleneck: 'api',
};
