import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'script', sub: 'order again', x: 0.5, y: 4, w: 5, h: 2, kind: 'plain' };
const original: FlowNode = { id: 'old', label: 'old order', x: 9.5, y: 1, w: 5, h: 2, kind: 'db' };
const copy: FlowNode = { id: 'copy', label: 'copy', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'cache' };
const address: FlowNode = { id: 'addr', label: 'address', sub: 'city', x: 18.5, y: 4, w: 5, h: 2, kind: 'plain' };

export const changedOriginal: Scenario = {
  id: 'changed-original',
  title: 'Last week’s order moved to Leeds',
  situation:
    'An “Order again” form starts from a copy of last week’s order, made with `{ ...order }`. When the script runs `copy.address.city = \'Leeds\'`, the city of the old order changes to Leeds as well. An order is plain data: text, numbers, arrays and objects.',
  question: 'How should the form make its copy so that edits stay in the copy?',
  problem: {
    label: 'The copy and the old order point at the same address, so changing the city changes both',
    w: 24,
    h: 10.5,
    nodes: [script, original, copy, address],
    hops: [
      { from: 'script', to: 'copy', label: '{ ...order }', note: 'The top level is copied. The address is not: both orders hold a link to it.' },
      { from: 'old', to: 'addr', label: 'its address', kind: 'data', note: 'The old order points at this object.' },
      { from: 'copy', to: 'addr', label: 'same address', kind: 'data', note: 'The copy points at the very same one.', tag: { addr: 'shared' } },
      { from: 'script', to: 'addr', label: 'city = Leeds', kind: 'error', note: 'The one shared object is changed, so the old order shows Leeds too.', set: { addr: 'hot' }, tag: { addr: 'old changed' } },
    ],
  },
  options: [
    {
      id: 'assign',
      text: 'Copy with `Object.assign({}, order)`',
      correct: false,
      why: '`Object.assign` is handy for merging the properties of objects into one. Like the spread, it copies one level only. The new object holds the same link to the same address.',
      flow: {
        label: 'Object assign copies only the top level, so the address is still shared',
        w: 24,
        h: 10.5,
        nodes: [script, original, copy, { ...address, tone: 'hot' }],
        hops: [
          { from: 'script', to: 'copy', label: 'Object.assign', note: 'A new outer object appears, with the same values as before.' },
          { from: 'copy', to: 'addr', label: 'same address', kind: 'data', note: 'One of those values is the link to the address.', tag: { addr: 'shared' } },
          { from: 'script', to: 'addr', label: 'city = Leeds', kind: 'error', note: 'The edit lands on the shared object again.', tag: { addr: 'old changed' } },
        ],
      },
    },
    {
      id: 'deep-copy',
      text: 'Copy with `structuredClone(order)`',
      correct: true,
      why: '`structuredClone` copies every level, so the copy gets its own address and its own item list. Editing them leaves the old order alone. It works here because an order is plain data.',
      flow: {
        label: 'A deep copy has its own address, so the old order keeps its city',
        w: 24,
        h: 10.5,
        nodes: [script, original, copy, { ...address, tone: 'hot' }, { id: 'new-addr', label: 'new address', x: 18.5, y: 7.5, w: 5, h: 2, kind: 'plain' }],
        hops: [
          { from: 'script', to: 'copy', label: 'structuredClone', note: 'The order is copied all the way down.' },
          { from: 'copy', to: 'new-addr', label: 'own address', kind: 'data', note: 'The copy points at a new address object.', tag: { 'new-addr': 'separate' } },
          { from: 'script', to: 'new-addr', label: 'city = Leeds', note: 'The edit changes only the new object.', tag: { 'new-addr': 'Leeds' } },
          { from: 'old', to: 'addr', label: 'its address', kind: 'response', note: 'The old order still shows the city it was sent to.', set: { addr: 'good' }, tag: { addr: 'unchanged' } },
        ],
      },
    },
    {
      id: 'freeze',
      text: 'Freeze the copy with `Object.freeze`',
      correct: false,
      why: 'Freezing helps to block accidental writes to an object’s own properties. It also stops at the top level, so the address inside can still be changed. And a form needs a copy it is allowed to edit.',
      flow: {
        label: 'Freezing the copy does not protect the address inside it',
        w: 24,
        h: 10.5,
        nodes: [script, original, copy, { ...address, tone: 'hot' }],
        hops: [
          { at: 'copy', note: 'The outer object can no longer be given new values.', tag: { copy: 'frozen' } },
          { from: 'copy', to: 'addr', label: 'same address', kind: 'data', note: 'The address it points at is not frozen.', tag: { addr: 'shared' } },
          { from: 'script', to: 'addr', label: 'city = Leeds', kind: 'error', note: 'The write goes through, and the old order changes.', tag: { addr: 'old changed' } },
        ],
      },
    },
  ],
  explainSimply:
    'You photocopy a folder’s cover, but the cover only says which drawer the address card is in. Both folders still use the same card. You need to copy the card too.',
  costs:
    '`structuredClone` throws on functions, and an instance of your own class comes out as a plain object without its methods. It also copies parts you may never edit, which is wasted work for a very large object.',
  lesson: { track: 'frontend', slug: 'js-values-types' },
  bottleneck: 'addr',
};
