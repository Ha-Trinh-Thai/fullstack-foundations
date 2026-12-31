import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const phone: FlowNode = { id: 'phone', label: 'phone', x: 0.3, y: 0.8, w: 3.4, h: 2, kind: 'client' };
const gate: FlowNode = { id: 'gw', label: 'gateway', sub: '15 s limit', x: 6.4, y: 0.8, w: 3.8, h: 2, kind: 'external' };
const api: FlowNode = { id: 'api', label: 'API', x: 13, y: 0.8, w: 4, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19.6, y: 0.8, w: 3.8, h: 2, kind: 'db' };
const worker: FlowNode = { id: 'wk', label: 'workers', sub: 'most idle', x: 13, y: 6.2, w: 4, h: 2, kind: 'worker' };

export const waitingPhoto: Scenario = {
  id: 'waiting-photo',
  title: 'The page hangs on a photo',
  situation:
    'A customer adds a photo, the page hangs and then shows an error, although the photo was saved after 1 second. The API then waits while one worker makes six sizes, each from the one before at 3 seconds each, and the gateway gives up on any request after 15 seconds. Most of your workers are idle.',
  question: 'How do you let customers carry on within a couple of seconds?',
  problem: {
    label: 'The API waits 18 seconds for one worker, and the gateway gives up at 15',
    w: 24,
    h: 9,
    nodes: [phone, gate, api, store, worker],
    hops: [
      { from: 'phone', to: 'gw', label: 'photo', kind: 'data', note: 'The customer sends one photo.' },
      { from: 'gw', to: 'api', label: 'POST /photos', kind: 'data', note: 'The gateway passes it on and starts its clock.' },
      { from: 'api', to: 'store', label: 'save, 1 s', kind: 'data', note: 'The original is safe after one second.' },
      { from: 'api', to: 'wk', label: 'six sizes', note: 'One worker makes them in turn, 18 seconds in all, and the API waits.', set: { api: 'hot' }, tag: { api: 'waiting 18 s' } },
      { from: 'gw', to: 'phone', label: 'error at 15 s', kind: 'error', note: 'The gateway gives up before the sizes are done.' },
    ],
  },
  options: [
    {
      id: 'more-workers',
      text: 'Run twice as many workers so that photos are done sooner',
      correct: false,
      why: 'More workers help when photos wait in line for a free one. Most are idle already. Each size is made from the one before, so one photo still takes 18 seconds.',
      flow: {
        label: 'Extra workers stay idle and one photo takes as long as before',
        w: 24,
        h: 9,
        nodes: [phone, gate, { ...api, tone: 'hot' }, store, { ...worker, sub: 'twice as many' }],
        hops: [
          { from: 'phone', to: 'gw', label: 'photo', kind: 'data', note: 'The customer tries again.' },
          { from: 'gw', to: 'api', label: 'POST /photos', kind: 'data', note: 'The request goes the same way.' },
          { from: 'api', to: 'wk', label: 'six sizes', note: 'One worker takes it, and the new ones have nothing to do.', tag: { api: 'waiting 18 s' } },
          { from: 'gw', to: 'phone', label: 'error at 15 s', kind: 'error', note: 'The same error appears.' },
        ],
      },
    },
    {
      id: 'longer-gateway',
      text: 'Raise the gateway’s time limit from 15 seconds to 60 seconds',
      correct: false,
      why: 'A higher limit helps a rare request that needs just a little longer, and it would stop this error. The customer still stares at a waiting page for about 19 seconds, and each upload holds a request open that long.',
      flow: {
        label: 'The upload now succeeds, after about 19 seconds of waiting',
        w: 24,
        h: 9,
        nodes: [phone, { ...gate, sub: '60 s limit' }, { ...api, tone: 'hot' }, store, worker],
        hops: [
          { from: 'phone', to: 'gw', label: 'photo', kind: 'data', note: 'The customer sends a photo.' },
          { from: 'gw', to: 'api', label: 'POST /photos', kind: 'data', note: 'The gateway is now prepared to wait.' },
          { from: 'api', to: 'wk', label: 'six sizes', note: 'The work takes the same 18 seconds.', tag: { api: 'waiting 18 s' } },
          { from: 'api', to: 'gw', label: '201', kind: 'response', note: 'The answer comes about 19 seconds after the start.' },
          { from: 'gw', to: 'phone', label: 'done, 19 s', kind: 'response', note: 'No error, but a long wait. Some people close the page.', tag: { phone: 'waited 19 s' } },
        ],
      },
    },
    {
      id: 'answer-early',
      text: 'Answer once the photo is saved, and let the page ask for sizes',
      correct: true,
      why: 'The API saves the original, records a job and answers `202 Accepted` with an address where the status can be checked. The page shows the customer the copy still on their phone, and asks that address every few seconds until the sizes are ready. No request waits on the slow work.',
      flow: {
        label: 'The API answers after one second and the sizes are made afterwards',
        w: 24,
        h: 9,
        nodes: [phone, gate, { ...api, tone: 'hot' }, store, worker],
        hops: [
          { from: 'phone', to: 'gw', label: 'photo', kind: 'data', note: 'The customer sends a photo.' },
          { from: 'gw', to: 'api', label: 'POST /photos', kind: 'data', note: 'The request reaches the API.' },
          { from: 'api', to: 'store', label: 'save, 1 s', kind: 'data', note: 'The original is stored.' },
          { from: 'api', to: 'wk', label: 'job', kind: 'event', note: 'A job asks for the six sizes, and nobody waits for it.' },
          { from: 'api', to: 'gw', label: '202', kind: 'response', note: 'The phone has its answer in about a second and shows its own copy of the photo.', set: { api: 'good' }, tag: { api: 'free again' } },
          { at: 'wk', note: 'The sizes are ready about 18 seconds later, and the page’s next check finds them.', tag: { wk: 'sizes ready' } },
        ],
      },
    },
  ],
  explainSimply:
    'At a print shop you do not stand at the counter while they make every size. They take your photo, give you a ticket and say “check back shortly”. The printing takes just as long, but you are free.',
  costs:
    'The page needs a “still processing” state and a message for when the job fails. Save the job together with the photo’s record so it cannot get lost, and make it safe to run twice. The sizes are not ready any sooner.',
  lesson: { track: 'backend', slug: 'background-jobs' },
  bottleneck: 'api',
};
