import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const parcels: FlowNode = { id: 'parcels', label: 'parcel system', x: 0.3, y: 2.5, w: 4.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 10, y: 2.5, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'parcel links', x: 19, y: 2.5, w: 4.5, h: 2, kind: 'db' };

export const usedUp: Scenario = {
  id: 'used-up',
  title: 'A short link on every parcel',
  situation:
    'A plan gives every parcel slip a short link on a new domain, with random codes of 4 letters and digits (62^4, about 14.8 million). You expect 100,000 parcels a day. Each link must work for 5 years, because customers use it to return things, sometimes long after they last opened it.',
  question: 'What do you change in the plan before launch?',
  problem: {
    label: 'At 100,000 links a day every four-character code is taken in about five months',
    w: 24,
    h: 7,
    nodes: [parcels, api, db],
    hops: [
      { from: 'parcels', to: 'api', label: '100,000 a day', note: 'Every parcel needs its own link.' },
      { from: 'api', to: 'db', label: 'save code', kind: 'data', note: 'Each link uses up one of 14.8 million codes.', tag: { db: 'filling' } },
      { at: 'db', note: '14.8 million divided by 100,000 is 148 days. As it fills, random picks hit taken codes more and more.', set: { db: 'hot' }, tag: { db: 'full by day 148' } },
      { from: 'api', to: 'parcels', label: 'no free code', kind: 'error', note: 'Parcels can no longer get a link.' },
    ],
  },
  options: [
    {
      id: 'delete-idle',
      text: 'Each week, delete links that nobody opened for a month',
      correct: false,
      why: 'Clearing out dead data saves space where nobody will ask for it again. A parcel link may sit unopened for months and then be needed for a return. Deleting it breaks a slip that the customer still holds.',
      flow: {
        label: 'Idle links are deleted, and a customer returning a parcel finds the link gone',
        w: 24,
        h: 7,
        nodes: [parcels, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'delete idle', kind: 'data', note: 'Links unopened for a month are removed.' },
          { from: 'parcels', to: 'api', label: 'open old link', note: 'Months later, a slip is used for a return.' },
          { from: 'api', to: 'parcels', label: 'not found', kind: 'error', note: 'The link was promised for 5 years.', tag: { db: 'link gone' } },
        ],
      },
    },
    {
      id: 'seven-chars',
      text: 'Count five years of links and use 7-character codes',
      correct: true,
      why: 'Five years is 100,000 × 365 × 5, about 182 million links. Seven characters give about 3.5 trillion codes, so random picks almost never clash and there is wide room for growth. Six would hold them too; seven is the roomier choice.',
      flow: {
        label: 'Seven-character codes leave almost all of the space free after five years',
        w: 24,
        h: 7,
        nodes: [parcels, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The sum comes first: 182 million links in 5 years.', tag: { api: '7 characters' } },
          { from: 'parcels', to: 'api', label: '100,000 a day', note: 'The same parcels arrive.' },
          { from: 'api', to: 'db', label: 'save code', kind: 'data', note: 'After 5 years well under 1% of the codes are taken.', set: { db: 'good' }, tag: { db: 'lots of room' } },
        ],
      },
    },
    {
      id: 'more-symbols',
      text: 'Allow `-` and `_` too, so there are more codes to use',
      correct: false,
      why: 'Extra symbols are harmless in a web address and do add codes. With 64 symbols, 4 characters give about 16.8 million, which lasts 168 days instead of 148. Each extra character multiplies the space by the number of symbols, which matters far more.',
      flow: {
        label: 'Two more symbols only delay the day when the codes run out',
        w: 24,
        h: 7,
        nodes: [parcels, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'Codes may now use 64 symbols.', tag: { api: '2 more symbols' } },
          { from: 'parcels', to: 'api', label: '100,000 a day', note: 'The same parcels arrive.' },
          { from: 'api', to: 'db', label: 'save code', kind: 'data', note: 'The space holds 16.8 million codes.', tag: { db: 'full by day 168' } },
        ],
      },
    },
  ],
  explainSimply:
    'You are about to print numbered tickets, and the roll only goes up to a number you will pass by spring. Before printing, work out how many tickets five years needs. Then add digits, with plenty spare.',
  costs:
    'Every link is three characters longer to print and type. Random codes still need the unique rule and a retry on a clash, and a code is all that protects a parcel page, so show no private details on it without a further check.',
  lesson: { track: 'system-design', slug: 'napkin-math' },
  bottleneck: 'db',
};
