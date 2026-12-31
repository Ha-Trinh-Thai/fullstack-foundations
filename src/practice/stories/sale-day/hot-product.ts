import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: 'two', x: 8.5, y: 4, kind: 'server' };
const node1: FlowNode = { id: 'n1', label: 'cache node 1', x: 18, y: 0.8, w: 5, h: 2, kind: 'cache' };
const node2: FlowNode = { id: 'n2', label: 'cache node 2', x: 18, y: 4, w: 5, h: 2, kind: 'cache' };
const node3: FlowNode = { id: 'n3', label: 'cache node 3', x: 18, y: 7.2, w: 5, h: 2, kind: 'cache' };

export const hotProduct: Scenario = {
  id: 'hot-product',
  title: 'The kettle that was on television',
  situation:
    'At midday you spread the cache over three small nodes, so that losing one does not empty it all, and each key lives on one of them. A TV show then featured a kettle: its page now gets 800 views a second, and its cached entry, full of reviews, is 150 KB in size. The node holding it is sending about 120 MB a second on a link that can carry about 125 at most, while the other two are almost idle.',
  question: 'Pages for the kettle are getting slow. What do you do first?',
  problem: {
    label: 'Every view of one product reads the same entry from the same cache node, which fills its network link',
    w: 24,
    h: 10,
    nodes: [shoppers, api, node1, node2, node3],
    hops: [
      { from: 'shop', to: 'api', label: '800 views/s', note: 'Viewers of the show all open the same page.' },
      { from: 'api', to: 'n1', label: 'get kettle', note: 'The kettle’s key always points to node 1.' },
      { from: 'n1', to: 'api', label: '150 KB each', kind: 'response', note: '800 times 150 KB is 120 MB every second, from one machine.', set: { n1: 'hot' }, tag: { n1: 'link 96%' } },
      { at: ['n2', 'n3'], note: 'The other nodes hold quiet products and have little to do.', tag: { n2: 'nearly idle', n3: 'nearly idle' } },
      { from: 'api', to: 'shop', label: 'slow page', kind: 'error', note: 'Pages wait for their turn on the full link.', set: { shop: 'hot' } },
    ],
  },
  options: [
    {
      id: 'local-copy',
      text: 'Keep a 1-second copy of that product inside each API server',
      correct: true,
      why: 'Each server answers its 400 views a second from its own memory and asks the cache once a second, one fetch at a time. Node 1 goes from 800 reads of this entry a second to about 2. Do this only for the few keys you have measured as very hot. Shrinking or compressing the entry would ease the link too and is worth doing, but node 1 would still answer every view.',
      flow: {
        label: 'Each API server keeps the kettle in memory for one second, so the cache node is read about twice a second',
        w: 24,
        h: 10,
        nodes: [shoppers, api, { ...node1, tone: 'hot' }, node2, node3],
        hops: [
          { from: 'api', to: 'n1', label: 'get kettle', note: 'Each server fetches the entry and keeps it in its own memory for 1 second.' },
          { from: 'n1', to: 'api', label: '150 KB', kind: 'response', note: 'Two servers, once a second each: about 0.3 MB a second.', tag: { api: 'keeps 1 s' } },
          { from: 'shop', to: 'api', label: '800 views/s', note: 'The same crowd arrives.' },
          { from: 'api', to: 'shop', label: 'page', kind: 'response', note: 'The servers answer from memory, and send each page compressed to about 25 KB.', set: { shop: 'good' } },
          { at: 'n1', note: 'The link is now almost empty, and the other products on this node are quick again.', set: { n1: 'good' }, tag: { n1: '~2 reads/s' } },
        ],
      },
    },
    {
      id: 'more-nodes',
      text: 'Add three more cache nodes so the load is shared out further',
      correct: false,
      why: 'More nodes help when many different keys together are too much for the cluster. Here the load is one key, and one key is not split: whichever node owns it serves all 800 reads.',
      flow: {
        label: 'With six cache nodes the one popular key still sits on a single node',
        w: 24,
        h: 13,
        nodes: [shoppers, api, { ...node1, tone: 'hot' }, node2, node3, { id: 'more', label: 'three new nodes', x: 18, y: 10.5, w: 5, h: 2, kind: 'cache' }],
        hops: [
          { from: 'n2', to: 'api', label: 'quiet keys', kind: 'data', note: 'Some quiet products move to the new nodes.', tag: { more: 'some keys' } },
          { from: 'api', to: 'n1', label: 'get kettle', note: 'In this layout the kettle stays on node 1. Had it moved, its new node would take the whole load.' },
          { from: 'n1', to: 'api', label: '150 KB each', kind: 'response', note: 'All 800 reads a second still come from one machine.', tag: { n1: 'link 96%' } },
          { at: ['n2', 'more'], note: 'Now there are more machines standing idle.', tag: { n2: 'nearly idle', more: 'nearly idle' } },
          { from: 'api', to: 'shop', label: 'slow page', kind: 'error', note: 'Shoppers wait just as long as before.', set: { shop: 'hot' } },
        ],
      },
    },
    {
      id: 'move-key',
      text: 'Move that product’s entry to one of the two idle cache nodes',
      correct: false,
      why: 'Moving keys helps when one node happens to hold several busy ones and they can be spread apart. Nearly all of this node’s traffic is a single key. The load moves with it, and the next node fills up instead.',
      flow: {
        label: 'The kettle moves to node 2, which then fills its own link',
        w: 24,
        h: 10,
        nodes: [shoppers, api, { ...node1, tone: 'hot' }, node2, node3],
        hops: [
          { at: ['n1', 'n2'], note: 'You tell the cache that node 2 now owns the kettle.', tag: { n2: 'has kettle' } },
          { from: 'api', to: 'n2', label: 'get kettle', note: 'All 800 views a second now ask node 2.' },
          { from: 'n2', to: 'api', label: '150 KB each', kind: 'response', note: 'The same 120 MB a second leaves a different machine.', set: { n2: 'hot', n1: 'normal' }, tag: { n2: 'link 96%' } },
          { from: 'api', to: 'shop', label: 'slow page', kind: 'error', note: 'Shoppers notice no difference. The hot spot has only moved, and node 1 is now the idle one.', set: { shop: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'A hundred people keep walking to one shelf to read the same notice. More shelves do not help, because the notice is only on one. Put a photocopy at each till, renew it often, and people stop walking there.',
  costs:
    'A view can be about a second older than the shared cache, and the two servers may briefly show different prices. Clearing the shared entry does not clear these copies, so checkout must still read price and stock from the main database. You also need a way to notice which keys are hot.',
  lesson: { track: 'system-design', slug: 'redis-cache-and-locks' },
  bottleneck: 'shop',
};
