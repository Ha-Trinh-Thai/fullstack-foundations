import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const sender: FlowNode = { id: 'sender', label: 'attacker', x: 0.3, y: 0.8, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 0.8, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', sub: 'shop’s address', x: 19, y: 0.8, w: 4.2, h: 2, kind: 'db' };
const worker: FlowNode = { id: 'wk', label: 'worker', x: 9.75, y: 6.4, w: 4, h: 2, kind: 'worker' };
const pc: FlowNode = { id: 'pc', label: 'infected PC', x: 0.3, y: 6.4, w: 3.6, h: 2, kind: 'client' };

export const fakePhoto: Scenario = {
  id: 'fake-photo',
  title: 'The cat that was not a cat',
  situation:
    'A security company reports that a virus on people’s computers downloads a harmful program from your shop’s address. The file is called `cat.jpg`, it was uploaded as a review photo, and it was sent with the type `image/jpeg`. Its contents are not a picture at all but a program.',
  question: 'How do you stop files like this from being served?',
  problem: {
    label: 'A program named like a photo is stored as it is and downloaded from the shop’s address',
    w: 24,
    h: 9,
    nodes: [sender, api, store, worker, pc],
    hops: [
      { from: 'sender', to: 'api', label: 'cat.jpg', kind: 'data', note: 'The upload is named and labelled as a JPEG photo.' },
      { from: 'api', to: 'store', label: 'save as is', kind: 'data', note: 'The bytes are stored exactly as they came.' },
      { at: 'store', note: 'Inside is a program, now served under the shop’s name.', set: { store: 'hot' }, tag: { store: 'a program' } },
      { from: 'pc', to: 'store', label: 'GET cat.jpg', note: 'The virus asks your shop for its next piece.' },
      { from: 'store', to: 'pc', label: 'program', kind: 'error', note: 'The shop hands it over.' },
    ],
  },
  options: [
    {
      id: 'decode-again',
      text: 'Open each upload as an image and save a fresh copy of it',
      correct: true,
      why: 'An image library reads the pixels and writes a new file, and only that new file is served. A program cannot be read as pixels, so it is rejected. Anything hidden beside a real picture is left out of the copy. Run the files you already hold through the same step.',
      flow: {
        label: 'A worker tries to read the file as a picture, fails and rejects it',
        w: 24,
        h: 9,
        nodes: [sender, api, { ...store, tone: 'hot' }, worker, pc],
        hops: [
          { from: 'sender', to: 'api', label: 'cat.jpg', kind: 'data', note: 'The same file is sent again. It is held where nobody can download it.' },
          { from: 'api', to: 'wk', label: 'check this', kind: 'data', note: 'A worker opens it, with limits on size and time.' },
          { at: 'wk', note: 'There are no pixels to read, so there is no copy to publish.', tag: { wk: 'rejected' } },
          { from: 'wk', to: 'store', label: 're-check old', kind: 'data', note: 'The old files go through the same step, and the first `cat.jpg` is removed.', set: { store: 'good' }, tag: { store: 'clean copies' } },
          { from: 'pc', to: 'store', label: 'GET cat.jpg', note: 'The virus asks again and finds nothing.' },
        ],
      },
    },
    {
      id: 'check-name',
      text: 'Accept only files whose names end in .jpg, .jpeg or .png',
      correct: false,
      why: 'A check on the name catches honest mistakes, such as a document picked by accident. The sender chooses the name, and this file already ends in .jpg. It says nothing about what is inside.',
      flow: {
        label: 'The program has a name ending in jpg, so it passes and is stored',
        w: 24,
        h: 9,
        nodes: [sender, api, { ...store, tone: 'hot' }, worker, pc],
        hops: [
          { from: 'sender', to: 'api', label: 'cat.jpg', kind: 'data', note: 'The attacker sends the same kind of file.' },
          { at: 'api', note: 'The name ends in .jpg, so the check is satisfied.', tag: { api: 'name ok' } },
          { from: 'api', to: 'store', label: 'save as is', kind: 'data', note: 'The program is stored.', tag: { store: 'a program' } },
          { from: 'store', to: 'pc', label: 'program', kind: 'error', note: 'The virus downloads it as before.' },
        ],
      },
    },
    {
      id: 'check-type',
      text: 'Accept only files that the browser says are a JPEG or PNG',
      correct: false,
      why: 'Checking the declared type filters out honest mistakes and is cheap to keep. It is only what the sender says, and an attacker can write any type they like. This file already claims `image/jpeg`.',
      flow: {
        label: 'The sender declares a JPEG type, so the program passes and is stored',
        w: 24,
        h: 9,
        nodes: [sender, api, { ...store, tone: 'hot' }, worker, pc],
        hops: [
          { from: 'sender', to: 'api', label: 'image/jpeg', kind: 'data', note: 'The request says this is a JPEG.' },
          { at: 'api', note: 'The API believes the label and does not look inside.', tag: { api: 'type ok' } },
          { from: 'api', to: 'store', label: 'save as is', kind: 'data', note: 'The program is stored.', tag: { store: 'a program' } },
          { from: 'store', to: 'pc', label: 'program', kind: 'error', note: 'Nothing has changed for the virus.' },
        ],
      },
    },
  ],
  explainSimply:
    'A parcel says “photographs” on the label, but the sender wrote the label. Instead of passing the parcel on, you take a new photo of each picture inside and pass on only your own photos. Whatever was not a picture goes nowhere.',
  costs:
    'Opening pictures takes CPU and memory, and a small file can unpack into a huge one, so limit pixels and time and keep the library updated. The copy loses details such as location data. No single check is complete, a virus scan is a useful extra, and documents and videos need their own checks.',
  lesson: { track: 'frameworks', slug: 'ex-uploads-streaming' },
  bottleneck: 'store',
};
