import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const phone: FlowNode = { id: 'phone', label: 'phones', x: 0.3, y: 3.5, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 0.6, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 3.5, w: 4.2, h: 2, kind: 'db' };

export const forgottenParts: Scenario = {
  id: 'forgotten-parts',
  title: 'Paying for files nobody can see',
  situation:
    'The storage you pay for has grown by 3.6 TB in 30 days, but the file list has barely changed. Every day about 300 uploads are started and abandoned with about 400 MB of parts already sent, mostly because the phone went away: no signal or a flat battery. The store keeps those parts, and the normal file list does not show them.',
  question: 'How do you stop this pile from growing?',
  problem: {
    label: 'Parts of abandoned uploads stay in the file store and are billed',
    w: 24,
    h: 8,
    nodes: [phone, api, store],
    hops: [
      { from: 'phone', to: 'api', label: 'start upload', note: 'A big upload begins.' },
      { from: 'phone', to: 'store', label: 'some parts', kind: 'data', note: 'About 400 MB arrives as parts.' },
      { at: 'phone', note: 'The battery dies. No message of any kind is sent.', set: { phone: 'down' }, tag: { phone: 'gone' } },
      { at: 'store', note: 'The store waits for the rest and keeps what it has, with no end date.', tag: { store: 'parts kept' } },
      { at: 'store', note: '300 a day at 400 MB is 120 GB a day, or 3.6 TB in 30 days.', set: { store: 'hot' }, tag: { store: '+3.6 TB' } },
    ],
  },
  options: [
    {
      id: 'clean-on-close',
      text: 'Delete a seller’s unfinished parts when they close the upload page',
      correct: false,
      why: 'Telling the server when someone leaves on purpose frees that space at once. A phone with no power or no signal cannot send anything, and that is how most of these uploads stop. It would also throw away uploads that someone meant to resume.',
      flow: {
        label: 'A phone that dies sends no close message, so its parts remain',
        w: 24,
        h: 8,
        nodes: [phone, api, { ...store, tone: 'hot' }],
        hops: [
          { from: 'phone', to: 'store', label: 'some parts', kind: 'data', note: 'An upload is under way.' },
          { at: 'phone', note: 'The signal is lost and does not come back.', set: { phone: 'down' }, tag: { phone: 'gone' } },
          { from: 'phone', to: 'api', label: 'page closed', kind: 'error', note: 'The message that should start the clean-up never arrives.' },
          { at: 'store', note: 'The parts stay, and the pile grows nearly as fast.', tag: { store: 'still growing' } },
        ],
      },
    },
    {
      id: 'expire-unfinished',
      text: 'Let the store delete any upload left unfinished for seven days',
      correct: true,
      why: 'This is a lifecycle rule, a clean-up setting in the store itself, so it needs nothing from the phone. It aborts uploads started more than 7 days ago and never completed, and frees their parts, old leftovers included. At 120 GB a day, about 840 GB of waiting parts remain instead of a pile without end.',
      flow: {
        label: 'A rule in the store removes uploads that are seven days old and unfinished',
        w: 24,
        h: 8,
        nodes: [phone, api, { ...store, tone: 'hot' }],
        hops: [
          { at: 'store', note: 'You add the rule once, in the store’s settings.', tag: { store: '7-day rule' } },
          { from: 'phone', to: 'store', label: 'some parts', kind: 'data', note: 'An upload starts and is abandoned as before.' },
          { at: 'phone', note: 'The phone is gone, and it does not matter.', set: { phone: 'down' }, tag: { phone: 'gone' } },
          { at: 'store', note: 'After 7 days the store aborts the upload and frees its parts.', tag: { store: 'parts freed' } },
          { at: 'store', note: 'The pile levels off at about a week’s worth.', set: { store: 'good' }, tag: { store: 'about 840 GB' } },
        ],
      },
    },
    {
      id: 'delete-oldest',
      text: 'Delete the oldest files when the store grows past a set size',
      correct: false,
      why: 'A size limit suits a cache, where anything removed can be made again. Here the oldest files are finished ones that customers and sellers rely on. The abandoned parts keep arriving and push out more real files.',
      flow: {
        label: 'Old finished files are deleted while unfinished parts keep piling up',
        w: 24,
        h: 8,
        nodes: [phone, api, { ...store, tone: 'hot' }],
        hops: [
          { at: 'store', note: 'The store passes the size you set.', tag: { store: 'over limit' } },
          { from: 'api', to: 'store', label: 'delete oldest', kind: 'data', note: 'Your job removes the oldest files in the list, which are finished ones.' },
          { from: 'phone', to: 'store', label: 'some parts', kind: 'data', note: 'New uploads are still abandoned every day.' },
          { at: 'store', note: 'Real files are gone, and the hidden parts take their place.', tag: { store: 'files lost' } },
        ],
      },
    },
  ],
  explainSimply:
    'A cloakroom keeps collecting coats that people hung up half-way and forgot. Waiting for each person to say goodbye fails, because many just vanish. A rule that clears anything unclaimed after a week works without them.',
  costs:
    'An upload paused for more than 7 days has to start again. The database may still list those uploads as pending, so tidy those rows too. The store is not instant: parts can stay a little past the seventh day.',
  lesson: { track: 'system-design', slug: 'files' },
  bottleneck: 'store',
};
