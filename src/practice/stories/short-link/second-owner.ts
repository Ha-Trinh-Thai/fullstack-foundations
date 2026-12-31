import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const visitor: FlowNode = { id: 'visitor', label: 'flyer reader', x: 0.3, y: 1, w: 4.5, h: 2, kind: 'client' };
const maker: FlowNode = { id: 'maker', label: 'new customer', x: 0.3, y: 6, w: 4.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 10, y: 3.5, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'links', x: 19, y: 3.5, kind: 'db' };

export const secondOwner: Scenario = {
  id: 'second-owner',
  title: 'The old flyer and the stranger',
  situation:
    'Customers’ links expire after a year, and a nightly job then deletes them and puts their codes in a pool that new links draw from first. A florist’s two-year-old flyer, still pinned up in shops, now opens a stranger’s page. People keep printed links for many years.',
  question: 'What should happen when a link’s year is up?',
  problem: {
    label: 'An expired code is handed to a new customer, so the link on an old flyer opens that customer’s page',
    w: 24,
    h: 9,
    nodes: [visitor, maker, api, db],
    hops: [
      { from: 'api', to: 'db', label: 'delete expired', kind: 'data', note: 'The florist’s link is a year old. Its code goes into the pool.' },
      { from: 'maker', to: 'api', label: 'new link', note: 'Another customer asks for a short link.' },
      { from: 'api', to: 'db', label: 'save old code', kind: 'data', note: 'The pool supplies the florist’s code, now pointing somewhere else.', tag: { db: 'new target' } },
      { from: 'visitor', to: 'api', label: 'open flyer link', note: 'Someone types the link from the old flyer.' },
      { from: 'api', to: 'visitor', label: 'stranger’s page', kind: 'error', note: 'The paper has not changed, but where it leads has.', set: { visitor: 'hot' }, tag: { visitor: 'wrong page' } },
    ],
  },
  options: [
    {
      id: 'retire-code',
      text: 'Mark the link expired and retire its code for good',
      correct: true,
      why: 'Keep the row, mark it expired and answer with a page that says so. The row keeps its code taken, so no later link can get it, and the nightly job only marks rows. Throw away the pool, including the codes still waiting in it. Codes already handed to a second owner need sorting out by hand.',
      flow: {
        label: 'The expired code stays taken, so a new customer gets a fresh code and the old flyer shows an expiry notice',
        w: 24,
        h: 9,
        nodes: [{ ...visitor, tone: 'hot' }, maker, api, db],
        hops: [
          { from: 'api', to: 'db', label: 'mark expired', kind: 'data', note: 'The row stays, so its code stays taken.' },
          { from: 'maker', to: 'api', label: 'new link', note: 'Another customer asks for a short link.' },
          { from: 'api', to: 'db', label: 'save fresh code', kind: 'data', note: 'It gets a code that no link has had.', tag: { db: 'one owner each' } },
          { from: 'visitor', to: 'api', label: 'open flyer link', note: 'Someone types the old link.' },
          { from: 'api', to: 'visitor', label: 'link expired', kind: 'response', note: 'An honest notice is far better than a stranger’s page.', set: { visitor: 'good' }, tag: { visitor: 'told the truth' } },
        ],
      },
    },
    {
      id: 'wait-month',
      text: 'Hold each code for a month before anyone else gets it',
      correct: false,
      why: 'A waiting period helps when old copies of a link die out quickly, such as a code sent by text for one day. Flyers stay up for years. A month only moves the day on which the wrong page appears.',
      flow: {
        label: 'After a month of waiting the code is handed out again and the old flyer opens a stranger’s page',
        w: 24,
        h: 9,
        nodes: [{ ...visitor, tone: 'hot' }, maker, api, db],
        hops: [
          { at: 'db', note: 'The freed code rests for a month.', tag: { db: 'on hold' } },
          { from: 'maker', to: 'api', label: 'new link', note: 'Later, another customer asks for a link.' },
          { from: 'api', to: 'db', label: 'save old code', kind: 'data', note: 'The month is over, so the code is handed out.', tag: { db: 'new target' } },
          { from: 'visitor', to: 'api', label: 'open flyer link', note: 'The flyer is still up.' },
          { from: 'api', to: 'visitor', label: 'stranger’s page', kind: 'error', note: 'The same mistake, one month later.', tag: { visitor: 'wrong page' } },
        ],
      },
    },
    {
      id: 'five-years',
      text: 'Let every link live for five years before it expires',
      correct: false,
      why: 'A longer life keeps more old flyers working, which may well be worth doing. But the job still frees the code at the end, and paper can outlast five years. The florist’s problem returns later, with more links behind it.',
      flow: {
        label: 'With a five-year life the code is still freed in the end, and a very old flyer opens another page',
        w: 24,
        h: 9,
        nodes: [{ ...visitor, tone: 'hot' }, maker, api, db],
        hops: [
          { at: 'db', note: 'Links now expire after five years.', tag: { db: 'longer life' } },
          { from: 'api', to: 'db', label: 'delete expired', kind: 'data', note: 'Year five arrives, and the code goes into the pool.' },
          { from: 'maker', to: 'api', label: 'new link', note: 'Another customer receives that code.' },
          { from: 'visitor', to: 'api', label: 'open flyer link', note: 'An old flyer is still around.' },
          { from: 'api', to: 'visitor', label: 'stranger’s page', kind: 'error', note: 'The mistake was only put off.', tag: { visitor: 'wrong page' } },
        ],
      },
    },
  ],
  explainSimply:
    'A phone company gives your old number to someone new, and friends with your old card now ring a stranger. It is kinder to never hand that number out again and play a message saying it is closed.',
  costs:
    'Expired rows stay in the table, and short or memorable codes are never freed for someone else. You also need an expiry page, and a rule for an owner who wants their own old link back.',
  lesson: { track: 'system-design', slug: 'design-url-shortener' },
  bottleneck: 'visitor',
};
