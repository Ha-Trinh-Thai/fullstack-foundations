import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const seller: FlowNode = { id: 'seller', label: 'sellers', x: 0.3, y: 3.5, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 0.6, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 3.5, w: 4.2, h: 2, kind: 'db' };
const worker: FlowNode = { id: 'wk', label: 'worker', x: 9.75, y: 6.4, w: 4, h: 2, kind: 'worker' };

export const sameManual: Scenario = {
  id: 'same-manual',
  title: 'Four thousand copies of one manual',
  situation:
    '4,000 sellers of the same coffee machine have each uploaded the maker’s 50 MB manual, and these files now take 200 GB. A spot check shows that they match byte for byte, under names such as `manual.pdf`, `guide-final.pdf` and `scan3.pdf`. Other sellers also use the name `manual.pdf`, for quite different products.',
  question: 'How do you stop paying for the same manual again and again?',
  problem: {
    label: 'Every seller’s upload of the same manual is kept as another file',
    w: 24,
    h: 9,
    nodes: [seller, api, store, worker],
    hops: [
      { from: 'seller', to: 'api', label: 'may I upload?', note: 'Each seller asks for a link, under whatever name their file has.' },
      { from: 'seller', to: 'store', label: 'manual, 50 MB', kind: 'data', note: 'The bytes go straight to the file store.' },
      { from: 'seller', to: 'store', label: 'same 50 MB', kind: 'data', note: 'The next seller sends exactly the same bytes, and they are stored once more.' },
      { at: 'store', note: '4,000 files of 50 MB make 200 GB, and only 50 MB of it is different.', set: { store: 'hot' }, tag: { store: '200 GB' } },
    ],
  },
  options: [
    {
      id: 'compress',
      text: 'Compress every manual before it goes into the file store',
      correct: false,
      why: 'Compression saves a lot on plain text such as logs or CSV files. A PDF full of pictures is mostly compressed already, and this one only shrinks from 50 MB to 48 MB. You would still keep 4,000 of them, about 192 GB.',
      flow: {
        label: 'Each manual shrinks a little, and there are still 4,000 of them',
        w: 24,
        h: 9,
        nodes: [seller, api, { ...store, tone: 'hot' }, worker],
        hops: [
          { from: 'seller', to: 'store', label: 'manual, 50 MB', kind: 'data', note: 'The upload arrives as before.' },
          { from: 'wk', to: 'store', label: 'compress', kind: 'data', note: 'A worker rewrites it, and 50 MB becomes 48 MB.', tag: { wk: '2 MB saved' } },
          { from: 'seller', to: 'store', label: 'manual, 50 MB', kind: 'data', note: 'Every other seller still adds a copy of their own.' },
          { at: 'store', note: '4,000 files of 48 MB are still about 192 GB.', tag: { store: '192 GB' } },
        ],
      },
    },
    {
      id: 'by-name',
      text: 'Keep just one file for each file name that sellers send',
      correct: false,
      why: 'A name check can warn one seller who uploads the same file twice by mistake. A name is only what somebody typed. These copies have many names, and different manuals share one, so some sellers would be shown the wrong document.',
      flow: {
        label: 'Copies with other names stay, and a different manual with the same name is lost',
        w: 24,
        h: 9,
        nodes: [seller, api, { ...store, tone: 'hot' }, worker],
        hops: [
          { from: 'seller', to: 'api', label: 'scan3.pdf', note: 'The coffee manual arrives under a new name, so it counts as new.' },
          { from: 'seller', to: 'store', label: '50 MB again', kind: 'data', note: 'Another copy is stored.' },
          { from: 'seller', to: 'api', label: 'manual.pdf', note: 'A toaster seller sends a manual with a name already in use.' },
          { from: 'api', to: 'seller', label: 'already have it', kind: 'error', note: 'The toaster page now shows the coffee manual.', tag: { store: 'wrong file' } },
        ],
      },
    },
    {
      id: 'by-hash',
      text: 'Name each file by a hash of its bytes and keep just one',
      correct: true,
      why: 'A hash such as SHA-256 is a fingerprint worked out from the bytes: identical files get the same one, whatever they are called, and different files in practice never do. A worker computes it on your side after the upload, and each seller’s database row, with their own file name, points to the one stored copy. A one-off job can clean up the 4,000 copies the same way.',
      flow: {
        label: 'A worker fingerprints each upload and every matching row points to one stored file',
        w: 24,
        h: 9,
        nodes: [seller, api, { ...store, tone: 'hot' }, worker],
        hops: [
          { from: 'seller', to: 'store', label: 'manual, 50 MB', kind: 'data', note: 'The upload lands in a temporary place first.' },
          { from: 'wk', to: 'store', label: 'read and hash', kind: 'data', note: 'A worker reads the bytes and computes the fingerprint.', tag: { wk: 'hash 9c4e…' } },
          { at: 'store', note: 'A file called `9c4e…` is already there, so the new copy is thrown away. The seller’s row points to the old one.' },
          { from: 'wk', to: 'store', label: 'merge old', kind: 'data', note: 'The one-off job does the same for the files already held.' },
          { at: 'store', note: 'One 50 MB file now serves all 4,000 sellers.', set: { store: 'good' }, tag: { store: '50 MB' } },
        ],
      },
    },
  ],
  explainSimply:
    'A library does not buy a new copy of a book each time a reader brings one with a different cover note. It checks whether the pages are the same, keeps one, and writes each reader’s label on an index card that points to it.',
  costs:
    'A file may now have thousands of owners, so delete it only when no row points to it. Hashing takes CPU, duplicates are still uploaded before they are dropped, and a manual that differs by one byte is a separate file.',
  lesson: { track: 'devops', slug: 'ops-images-layers' },
  bottleneck: 'store',
};
