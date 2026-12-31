import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const phone: FlowNode = { id: 'phone', label: 'phone', x: 0.3, y: 4, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 0.6, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 4, w: 4.2, h: 2, kind: 'db' };

export const restartFromZero: Scenario = {
  id: 'restart-from-zero',
  title: 'Cut off in the tunnel, then back to zero',
  situation:
    'A seller on a train sends a 2 GB video from her phone straight to the file store in one request, which takes about 25 minutes. The phone loses its network in the tunnels and never stays connected for more than about 10 minutes at a time. The file store reports a lost connection, not a time limit, and each new attempt begins at zero.',
  question: 'How do you get her video into the store?',
  problem: {
    label: 'The upload breaks when the phone loses its network, and the next attempt starts from zero',
    w: 24,
    h: 9,
    nodes: [phone, api, store],
    hops: [
      { from: 'phone', to: 'api', label: 'may I upload?', note: 'The API allows it and returns a link to the file store.' },
      { from: 'phone', to: 'store', label: 'one 2 GB PUT', kind: 'data', note: 'The whole video travels as a single request.', tag: { phone: '40% sent' } },
      { at: 'phone', note: 'The train enters a tunnel and the network is gone.', set: { phone: 'down' }, tag: { phone: 'no network' } },
      { from: 'phone', to: 'store', label: 'cut off', kind: 'error', note: 'A single request that stops half-way leaves no file behind.', set: { store: 'hot' }, tag: { store: 'nothing kept' } },
      { from: 'phone', to: 'store', label: 'from 0%', kind: 'data', note: 'The next attempt sends the first byte again.', set: { phone: 'normal' }, tag: { phone: '0% sent' } },
    ],
  },
  options: [
    {
      id: 'auto-restart',
      text: 'Make the app start the upload again by itself when it breaks',
      correct: false,
      why: 'Automatic retry helps a short upload, where the next attempt has a good chance to finish. Here each attempt needs about 25 minutes without a break, and she never gets more than about 10. It saves her a tap and uses up her mobile data.',
      flow: {
        label: 'Each automatic attempt is cut off again before it can finish',
        w: 24,
        h: 9,
        nodes: [phone, api, store],
        hops: [
          { from: 'phone', to: 'store', label: 'attempt 1', kind: 'data', note: 'The video goes up as one request.' },
          { from: 'phone', to: 'store', label: 'cut off', kind: 'error', note: 'A tunnel ends it after 10 minutes at most.' },
          { from: 'phone', to: 'store', label: 'attempt 2', kind: 'data', note: 'The app starts again at once, from zero.', tag: { phone: '0% sent' } },
          { from: 'phone', to: 'store', label: 'cut off', kind: 'error', note: 'No attempt ever reaches the end.', set: { store: 'hot' }, tag: { store: 'still nothing' } },
        ],
      },
    },
    {
      id: 'small-parts',
      text: 'Send the file in small parts, so one drop loses only a little',
      correct: true,
      why: 'With a multipart upload, 2 GB becomes 256 parts of 8 MB, and the store keeps each part that arrives. After a drop, the app asks which parts are there and sends only the rest. It then tells the store to join them into one file.',
      flow: {
        label: 'The store keeps the parts that arrived, and the phone sends only the others',
        w: 24,
        h: 9,
        nodes: [phone, api, { ...store, tone: 'hot' }],
        hops: [
          { from: 'phone', to: 'store', label: 'parts 1-100', kind: 'data', note: 'Each part is its own small request, and the store keeps it.', tag: { store: '100 kept' } },
          { at: 'phone', note: 'A tunnel. Only the parts still on the way are lost.', set: { phone: 'down' }, tag: { phone: 'no network' } },
          { from: 'phone', to: 'api', label: 'which parts?', note: 'Back online, the app asks, and the API looks it up in the store.', set: { phone: 'normal' } },
          { from: 'api', to: 'phone', label: '1-100 are there', kind: 'response', note: 'The answer also brings fresh links for the rest.', tag: { phone: '156 left' } },
          { from: 'phone', to: 'store', label: 'parts 101-256', kind: 'data', note: 'Progress only moves forward, across as many tunnels as it takes.' },
          { from: 'phone', to: 'store', label: 'complete', note: 'The store joins the parts into one video.', set: { store: 'good' }, tag: { store: 'video saved' } },
        ],
      },
    },
    {
      id: 'longer-limit',
      text: 'Raise the file store’s time limit so a long upload can finish',
      correct: false,
      why: 'A longer limit helps when the service cuts off an upload that is slow but still connected. The error here is a lost connection, so no limit was reached. Waiting longer cannot carry bytes through a tunnel.',
      flow: {
        label: 'With a longer limit the tunnel still breaks the single request',
        w: 24,
        h: 9,
        nodes: [phone, api, store],
        hops: [
          { at: 'store', note: 'The store may now wait much longer for one upload.', tag: { store: 'longer limit' } },
          { from: 'phone', to: 'store', label: 'one 2 GB PUT', kind: 'data', note: 'The video still travels as one request.' },
          { from: 'phone', to: 'store', label: 'cut off', kind: 'error', note: 'The network drops and the request ends.', tag: { store: 'nothing kept' } },
          { from: 'phone', to: 'store', label: 'from 0%', kind: 'data', note: 'She starts again from the beginning.', set: { store: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'Carrying a whole bookcase through a crowd, one stumble and you start over. Carry it one shelf at a time, and a stumble only costs you that shelf. The shelves already delivered stay delivered.',
  costs:
    'The app and API have more steps: an upload id to remember, a link for each part and a final call to join them. It does not make her connection faster, and if the page is reloaded she must pick the same file again. You also have to decide what happens to uploads that are never finished.',
  lesson: { track: 'system-design', slug: 'design-file-upload' },
  bottleneck: 'store',
};
