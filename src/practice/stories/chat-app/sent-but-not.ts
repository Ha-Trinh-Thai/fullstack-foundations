import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'on a train', x: 0.3, y: 0.8, w: 4, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 6, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'messages', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const sentButNot: Scenario = {
  id: 'sent-but-not',
  title: 'A question nobody received',
  situation:
    'A shopper on a train sends a question just as the signal goes for 3 minutes, and it appears in the chat at once. The request fails, the page ignores the error, and the shopper waits for an answer to a question that staff never received.',
  question: 'What should the chat window do about this?',
  problem: {
    label: 'The message appears on the shopper screen, the request fails silently and staff receive nothing',
    w: 24,
    h: 9,
    nodes: [shopper, staff, api, db],
    hops: [
      { at: 'shop', note: 'The message is drawn in the chat the moment the shopper taps Send.', tag: { shop: 'looks sent' } },
      { from: 'shop', to: 'api', label: 'send', kind: 'error', note: 'There is no signal, so the request never arrives.' },
      { at: 'shop', note: 'The page ignores the failure, and the message stays on screen like any other.', set: { shop: 'hot' } },
      { at: 'staff', note: 'Staff have nothing to answer.', tag: { staff: 'nothing' } },
    ],
  },
  options: [
    {
      id: 'five-tries',
      text: 'Resend it five more times over the next 10 seconds',
      correct: false,
      why: 'A few automatic retries are good for a brief blip, and the shopper never notices it. This signal is gone for 3 minutes, so all five fail, and the page still says nothing.',
      flow: {
        label: 'Five retries all fail within 10 seconds and the message still looks sent',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { from: 'shop', to: 'api', label: 'send', kind: 'error', note: 'The first try fails.' },
          { from: 'shop', to: 'api', label: '5 retries', kind: 'error', note: 'All five happen while there is still no signal.', tag: { shop: '10 s later' } },
          { at: 'shop', note: 'The page gives up without a word, and the message stays on screen.', set: { shop: 'hot' }, tag: { shop: 'looks sent' } },
          { at: 'staff', note: 'The question never arrives.', tag: { staff: 'nothing' } },
        ],
      },
    },
    {
      id: 'save-local',
      text: 'Save it in the browser so that it is still there after a reload',
      correct: false,
      why: 'Keeping a local copy stops typed text being lost when the tab reloads. On its own it sends nothing and tells nobody: the message still looks sent, and staff still do not have it.',
      flow: {
        label: 'The message survives a reload in the browser but still never reaches staff',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { at: 'shop', note: 'The page saves the message in browser storage.', tag: { shop: 'saved here' } },
          { from: 'shop', to: 'api', label: 'send', kind: 'error', note: 'The request fails as before.' },
          { at: 'shop', note: 'After a reload the message is still shown, as if it had gone.', set: { shop: 'hot' }, tag: { shop: 'looks sent' } },
          { at: 'staff', note: 'A copy on the shopper’s device does not help staff.', tag: { staff: 'nothing' } },
        ],
      },
    },
    {
      id: 'show-state',
      text: 'Mark it “sending”, then “not sent” with a Retry button',
      correct: true,
      why: 'Showing the message at once is fine as long as the screen says what is really known. Give the request a time limit; if it fails, mark the message “not sent” and offer Retry, so the shopper can act when the signal returns.',
      flow: {
        label: 'The message is marked sending, then not sent, and the shopper retries when the signal is back',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { at: 'shop', note: 'The message appears at once, marked “sending”.', tag: { shop: 'sending' } },
          { from: 'shop', to: 'api', label: 'send', kind: 'error', note: 'The request fails.' },
          { at: 'shop', note: 'The mark changes to “not sent”, with a Retry button beside it.', set: { shop: 'hot' }, tag: { shop: 'not sent' } },
          { from: 'shop', to: 'api', label: 'retry', note: '3 minutes later the signal is back, and the shopper taps Retry.' },
          { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'This time the message is stored.' },
          { from: 'api', to: 'shop', label: 'saved', kind: 'response', note: 'Only now does the page call it sent.', set: { shop: 'good' }, tag: { shop: 'sent' } },
        ],
      },
    },
  ],
  explainSimply:
    'A letter you have written is not a letter you have posted. Keep it marked “still to post” until it is in the box, and if the box was shut, say so.',
  costs:
    'The message still waits for the shopper to tap Retry, and is lost if they close the tab first. “Not sent” can also be wrong: the request may have arrived and only the answer got lost. So the page must give each message an id before the first try and reuse it on every retry, and the server must save it once and answer “saved” again.',
  lesson: { track: 'frontend', slug: 'dp-optimistic-offline' },
  bottleneck: 'shop',
};
