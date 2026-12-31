import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const cartCi: FlowNode = { id: 'cart', label: 'cart tests', sub: 'cart team', x: 0.5, y: 1, w: 4.5, kind: 'worker' };
const headCi: FlowNode = { id: 'head', label: 'header tests', sub: 'shell team', x: 0.5, y: 7, w: 4.5, kind: 'worker' };
const page: FlowNode = { id: 'page', label: 'live header', sub: 'in the browser', x: 18.5, y: 4, w: 4.5, kind: 'client' };

export const renamedField: Scenario = {
  id: 'renamed-field',
  title: 'Green, green, undefined',
  situation:
    'The cart team renames `count` to `itemCount` in the `cart:changed` event, updates its own tests and releases. The header’s tests feed it a hand-written sample that still says `count`, so they pass too. In the live shop the header reads “undefined items”.',
  question: 'How would you stop the next change like this before it reaches shoppers?',
  problem: {
    label: 'Both teams’ tests pass, and the live header cannot read the renamed field',
    w: 24,
    h: 10,
    nodes: [cartCi, headCi, page],
    hops: [
      { at: 'cart', note: 'The cart’s tests were updated with the new name, so they pass.', tag: { cart: 'green' } },
      { at: 'head', note: 'The header’s tests use an old sample of the event, so they pass as well.', tag: { head: 'green' } },
      { from: 'cart', to: 'page', label: 'itemCount: 1', kind: 'event', note: 'After the release, the real event meets the real header for the first time.' },
      { at: 'page', note: 'The header looks for the old name and finds nothing.', set: { page: 'hot' }, tag: { page: 'undefined items' } },
    ],
  },
  options: [
    {
      id: 'contract',
      text: 'Check the cart’s event against what the header reads',
      correct: true,
      why: 'This is a consumer-driven contract: the header team writes down the event name and fields it reads, and the cart’s pipeline checks the real event against that file. A rename then turns the cart’s build red and names who would break. It only covers what was written down, and the header’s sample should come from the same file.',
      flow: {
        label: 'The header states what it reads, and the cart pipeline fails on a rename before release',
        w: 24,
        h: 10,
        nodes: [cartCi, headCi, { ...page, tone: 'hot' }],
        hops: [
          { from: 'head', to: 'cart', label: 'reads count', kind: 'data', note: 'The header team hands over what it needs from the event.' },
          { at: 'cart', note: 'On the next rename, the cart’s event no longer has that field.', set: { cart: 'down' }, tag: { cart: 'red: header' } },
          { at: 'page', note: 'Nothing is released, so the header keeps working.', set: { page: 'good' }, tag: { page: '1 item' } },
        ],
      },
    },
    {
      id: 'chat',
      text: 'Announce every event change in a shared team chat first',
      correct: false,
      why: 'A message gives other teams time to plan, and is good manners for a large change. It depends on someone reading it and knowing that their code uses that field. Nothing stops the release if they miss it.',
      flow: {
        label: 'The rename is announced, missed, and released anyway',
        w: 24,
        h: 10,
        nodes: [cartCi, headCi, { ...page, tone: 'hot' }],
        hops: [
          { from: 'cart', to: 'head', label: 'message', kind: 'data', note: 'The cart team posts the rename among many other messages.' },
          { at: 'head', note: 'Nobody there connects it with the header. Its tests stay green.', tag: { head: 'green' } },
          { from: 'cart', to: 'page', label: 'itemCount: 1', kind: 'event', note: 'The release goes out on schedule.' },
          { at: 'page', note: 'The header breaks as before.', tag: { page: 'undefined items' } },
        ],
      },
    },
    {
      id: 'more-tests',
      text: 'Write many more header tests, for every kind of cart count',
      correct: false,
      why: 'More cases find mistakes inside the header, such as a wrong plural. Each of them still builds its own sample of the event, with the old name. A test of the header alone cannot notice what the cart really sends.',
      flow: {
        label: 'The header has more tests, all with the old sample, and the rename still gets through',
        w: 24,
        h: 10,
        nodes: [cartCi, headCi, { ...page, tone: 'hot' }],
        hops: [
          { at: 'head', note: 'Zero, one and a thousand items are now tested, all with the field count.', tag: { head: 'all green' } },
          { at: 'cart', note: 'The cart’s own tests pass with the new name.', tag: { cart: 'green' } },
          { from: 'cart', to: 'page', label: 'itemCount: 1', kind: 'event', note: 'The real event goes out.' },
          { at: 'page', note: 'No test ever put these two together.', tag: { page: 'undefined items' } },
        ],
      },
    },
  ],
  explainSimply:
    'You change the lock and test your new key, while your neighbour checks their old key against a photo of the old lock. Both checks pass. Let the neighbour leave their key with you, so you try it before fitting the lock.',
  costs:
    'Two teams must now keep a shared file up to date and run it in the cart’s pipeline. A real rename takes steps: send both names, move the header over, then drop the old one.',
  lesson: { track: 'testing', slug: 'contract-testing' },
  bottleneck: 'page',
};
