import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ana: FlowNode = { id: 'ana', label: 'Ana', x: 0.3, y: 0.6, w: 3.6, h: 2, kind: 'client' };
const bo: FlowNode = { id: 'bo', label: 'Bo', x: 0.3, y: 6.4, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 3.5, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 3.5, w: 4.2, h: 2, kind: 'db' };

export const sameFilename: Scenario = {
  id: 'same-filename',
  title: 'Where did my picture go?',
  situation:
    'Ana and Bo each sent a review photo on Tuesday, and now both reviews show Bo’s. Both phones called the file `photo.jpg`, as many phones do. The API saves each review photo in the file store as `reviews/` followed by the name the phone sent.',
  question: 'How do you let every customer keep their own photo, with nothing extra to do?',
  problem: {
    label: 'Two photos with one name are saved in one place, and the second replaces the first',
    w: 24,
    h: 9,
    nodes: [ana, bo, api, store],
    hops: [
      { from: 'ana', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Ana sends her review photo.' },
      { from: 'api', to: 'store', label: 'save', kind: 'data', note: 'It is stored as `reviews/photo.jpg`.', tag: { store: 'Ana’s' } },
      { from: 'bo', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Later that day Bo sends a different picture with the same name.' },
      { from: 'api', to: 'store', label: 'save', kind: 'data', note: 'Saving to a place that is in use replaces what was there.', set: { store: 'hot' }, tag: { store: 'Ana’s gone' } },
    ],
  },
  options: [
    {
      id: 'random-id',
      text: 'Save each upload under a new random id of its own',
      correct: true,
      why: 'The API makes a UUID for every upload and uses it as the stored name, for example `reviews/` plus the id. Two random ids are, in practice, never the same, and no server has to ask another. The database row keeps the id beside the review, and the phone’s name if you want to show it.',
      flow: {
        label: 'Each photo gets its own id, so both are kept',
        w: 24,
        h: 9,
        nodes: [ana, bo, api, { ...store, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Ana sends her photo.' },
          { from: 'api', to: 'store', label: 'save 4f1a…', kind: 'data', note: 'The API picks the stored name itself.' },
          { from: 'bo', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Bo’s file has the same name on his phone.' },
          { from: 'api', to: 'store', label: 'save c82d…', kind: 'data', note: 'It gets a different id, so it lands somewhere else.', set: { store: 'good' }, tag: { store: 'both kept' } },
        ],
      },
    },
    {
      id: 'refuse-taken',
      text: 'Refuse an upload whose file name is already taken',
      correct: false,
      why: 'Refusing to overwrite is a useful safety net, and it would have saved Ana’s photo. But `photo.jpg` is taken for good after the first customer. Everyone after that gets an error and must rename a file on their phone.',
      flow: {
        label: 'The second customer is turned away because the name is taken',
        w: 24,
        h: 9,
        nodes: [ana, bo, api, { ...store, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Ana’s photo is the first with this name.' },
          { from: 'api', to: 'store', label: 'save', kind: 'data', note: 'It is stored.' },
          { from: 'bo', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Bo sends his.' },
          { from: 'api', to: 'bo', label: 'name taken', kind: 'error', note: 'His review goes up without a picture, or not at all.', tag: { store: 'one only' } },
        ],
      },
    },
    {
      id: 'add-date',
      text: 'Put the date of the upload in front of each file name',
      correct: false,
      why: 'A date in the name helps you find and tidy files by age. It only separates uploads from different days. Ana and Bo both sent theirs on Tuesday, so the two names are still identical.',
      flow: {
        label: 'Two photos sent on the same day still get the same name',
        w: 24,
        h: 9,
        nodes: [ana, bo, api, { ...store, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Ana sends her photo on Tuesday.' },
          { from: 'api', to: 'store', label: 'save dated', kind: 'data', note: 'The name is now Tuesday’s date plus `photo.jpg`.' },
          { from: 'bo', to: 'api', label: 'photo.jpg', kind: 'data', note: 'Bo sends his the same day.' },
          { from: 'api', to: 'store', label: 'save dated', kind: 'data', note: 'The result is the same name, and Ana’s photo is replaced again.', tag: { store: 'Ana’s gone' } },
        ],
      },
    },
  ],
  explainSimply:
    'A cloakroom that hangs coats under the owner’s first name will soon give two people the same hook. Handing each coat its own numbered ticket avoids that, whatever the owners are called.',
  costs:
    'Stored names no longer mean anything to a person, so you need the database to find a file. This does not bring back Ana’s photo: ask her to send it again, unless you have an older copy.',
  lesson: { track: 'system-design', slug: 'unique-ids' },
  bottleneck: 'store',
};
