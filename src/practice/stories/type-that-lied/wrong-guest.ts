import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'editor', x: 0.5, y: 0.8, kind: 'client' };
const tsc: FlowNode = { id: 'tsc', label: 'compiler', x: 10, y: 0.8, kind: 'worker' };
const api: FlowNode = { id: 'api', label: 'API', x: 0.5, y: 7.5, kind: 'server' };
const app: FlowNode = { id: 'app', label: 'running app', x: 10, y: 7.5, kind: 'server' };
const shop: FlowNode = { id: 'shop', label: 'packer', x: 19.5, y: 7.5, kind: 'client' };

export const wrongGuest: Scenario = {
  id: 'wrong-guest',
  title: 'A gift card on the scales',
  situation:
    "The packing screen crashes with `Cannot read properties of undefined (reading 'grams')`. It passes its `mugs: Mug[]` to `addGift(cart: Item[])`, which pushes a gift card into that list, then weighs every entry by `parcel.grams`. A `Mug` is an `Item` with a `parcel`, but a gift card is sent by email and has none.",
  question: 'What change makes the compiler reject what `addGift` does to the list?',
  problem: {
    label: 'A function pushes a gift card into a list of mugs and weighing it crashes',
    w: 24,
    h: 10.5,
    nodes: [dev, tsc, api, app, shop],
    hops: [
      { from: 'dev', to: 'tsc', label: 'addGift(mugs)', note: 'A list of mugs is accepted where a list of items is wanted.' },
      { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'Pushing an `Item` into an `Item[]` is legal inside the function.' },
      { at: 'app', note: 'Both names point at one list, so `mugs` now holds a gift card.', tag: { app: 'card added' } },
      { at: 'app', note: 'The card has no `parcel`, so reading `grams` throws.', set: { app: 'down' }, tag: { app: 'TypeError' } },
      { from: 'app', to: 'shop', label: 'white screen', kind: 'error', note: 'The order cannot be packed.' },
    ],
  },
  options: [
    {
      id: 'check-first',
      text: 'Check every entry is a mug before calling',
      correct: false,
      why: 'A check helps when a list may already contain something odd as it arrives. Here it holds only mugs at that moment, so the check passes. The card is added afterwards, inside `addGift`.',
      flow: {
        label: 'The check passes before the card is added, so the screen still crashes',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'check, then call', note: 'The test runs while the list still holds only mugs.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: '`addGift` may still push into the list.' },
          { at: 'app', note: 'The check succeeds, and then the card goes in.', tag: { app: 'card added' } },
          { from: 'app', to: 'shop', label: 'white screen', kind: 'error', note: 'Weighing the card throws.', tag: { app: 'TypeError' } },
        ],
      },
    },
    {
      id: 'readonly',
      text: 'Declare the parameter `readonly Item[]`',
      correct: true,
      why: 'A `readonly` list has no `push`, so `addGift` stops compiling and has to return a new list, `[...cart, gift]`. The list in `mugs` stays as it was, and weighing it works. Send the gift card from the returned list.',
      flow: {
        label: 'The function can no longer change the list, returns a new one and the mugs are weighed',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'readonly Item[]', note: 'The function promises only to read the list it is given.' },
          { from: 'tsc', to: 'dev', label: 'no push', kind: 'error', note: 'The build fails on the line that added the card.' },
          { from: 'dev', to: 'tsc', label: 'return a new list', note: 'The new list holds the mugs and the card.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The function no longer changes the list it was given.' },
          { from: 'app', to: 'shop', label: 'mugs weighed', kind: 'response', note: '`mugs` holds only mugs, so each has a parcel.', set: { app: 'good' } },
        ],
      },
    },
    {
      id: 'cast-call',
      text: 'Pass `mugs as Item[]` where you call it',
      correct: false,
      why: 'A cast can help when the compiler knows less than you do. It already accepts this list, so the cast adds nothing. No copy is made, and the same list receives the card.',
      flow: {
        label: 'The cast changes nothing and the card still lands in the list of mugs',
        w: 24,
        h: 10.5,
        nodes: [dev, tsc, api, { ...app, tone: 'down' }, shop],
        hops: [
          { from: 'dev', to: 'tsc', label: 'mugs as Item[]', note: 'This states a type the compiler already allowed.' },
          { from: 'tsc', to: 'app', label: 'build passes', kind: 'response', note: 'The cast is removed from the built code.' },
          { at: 'app', note: 'It is still one list, and the card goes into it.', tag: { app: 'card added' } },
          { from: 'app', to: 'shop', label: 'white screen', kind: 'error', note: 'The crash is unchanged.', tag: { app: 'TypeError' } },
        ],
      },
    },
  ],
  explainSimply:
    'You lend a friend your box of mugs, and they drop a postcard in. Let them only look inside, and copy what they need into their own box.',
  costs:
    'Functions that changed a list now build a new one, and each caller must use the result. `readonly` protects only where you declare it, and a cast can still remove it.',
  lesson: { track: 'typescript', slug: 'variance-assignability' },
  bottleneck: 'app',
};
