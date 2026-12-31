import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shop: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 5, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 5, w: 3.5, h: 2, kind: 'server' };
const d1: FlowNode = { id: 'd1', label: 'database 1', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const d2: FlowNode = { id: 'd2', label: 'database 2', x: 19, y: 3.5, w: 4.5, h: 2, kind: 'db' };
const d3: FlowNode = { id: 'd3', label: 'database 3', x: 19, y: 6.5, w: 4.5, h: 2, kind: 'db' };
const d4: FlowNode = { id: 'd4', label: 'database 4', x: 19, y: 9.5, w: 4.5, h: 2, kind: 'db' };
const all = ['d1', 'd2', 'd3', 'd4'];

export const todayIsFull: Scenario = {
  id: 'today-is-full',
  title: 'One busy, three idle',
  situation:
    'Every click on the shop is saved in one of four databases, chosen by date in turn: all of today in one, all of tomorrow in the next. At the evening peak 4,000 clicks a second arrive, a database can save 3,000, and the other three sit idle. No single shopper makes more than a tiny share of the clicks.',
  question: 'The four databases should share the saving. What do you change?',
  problem: {
    label: 'All of today’s clicks go to one of four databases, which cannot keep up',
    w: 24,
    h: 12,
    nodes: [shop, api, d1, d2, d3, d4],
    hops: [
      { from: 'shop', to: 'api', label: '4,000 clicks/s', note: 'The evening crowd is browsing.' },
      { at: 'api', note: 'The API looks at today’s date, and today belongs to database 1.', tag: { api: 'by date' } },
      { from: 'api', to: 'd1', label: 'all 4,000/s', kind: 'data', note: 'Every click goes to one database, which can save only 3,000 a second.', set: { d1: 'hot' }, tag: { d1: '4,000/s', d2: 'idle', d3: 'idle', d4: 'idle' } },
      { from: 'd1', to: 'api', label: 'falling behind', kind: 'error', note: 'A queue of unsaved clicks grows for as long as the peak lasts.' },
    ],
  },
  options: [
    {
      id: 'visitor-hash',
      text: 'Pick the database from a hash of each visitor’s id',
      correct: true,
      why: 'A hash turns the id into a scattered number, and the remainder after dividing by four picks a database. With very many visitors and none of them dominant, each gets about a quarter: 1,000 clicks a second. One visitor’s clicks always land in the same place.',
      flow: {
        label: 'A hash of the visitor id spreads the clicks over all four databases',
        w: 24,
        h: 12,
        nodes: [shop, api, { ...d1, tone: 'hot' }, d2, d3, d4],
        hops: [
          { from: 'shop', to: 'api', label: '4,000 clicks/s', note: 'The same evening crowd arrives.' },
          { at: 'api', note: 'The API hashes each visitor id and takes the remainder by four.', tag: { api: 'hash mod 4' } },
          { from: 'api', to: all, label: 'by hash', kind: 'data', note: 'About a quarter of the clicks reaches each database, well within 3,000.', set: { d1: 'good', d2: 'good', d3: 'good', d4: 'good' }, tag: { d1: '1,000/s', d2: '1,000/s', d3: '1,000/s', d4: '1,000/s' } },
          { from: all[0], to: 'api', label: 'saved', kind: 'response', note: 'Nothing queues, even at the peak.' },
        ],
      },
    },
    {
      id: 'fifth-database',
      text: 'Add a fifth database and include it in the daily turns',
      correct: false,
      why: 'More databases help when the old ones are filling up, because each one takes its turn less often. On any given day, still only one of them is saving. It gets all 4,000 clicks a second.',
      flow: {
        label: 'With five databases, one still takes every click of the day',
        w: 24,
        h: 12,
        nodes: [shop, api, { ...d1, tone: 'hot' }, d2, d3, d4, { id: 'd5', label: 'database 5', x: 9, y: 9.5, w: 4.5, h: 2, kind: 'db' }],
        hops: [
          { at: 'd5', note: 'A fifth database joins the rotation.', tag: { d5: 'new' } },
          { from: 'shop', to: 'api', label: '4,000 clicks/s', note: 'The next peak arrives.' },
          { from: 'api', to: 'd1', label: 'all 4,000/s', kind: 'data', note: 'Whichever database owns today takes every click. The other four wait.', tag: { d1: '4,000/s', d5: 'idle' } },
        ],
      },
    },
    {
      id: 'by-hour',
      text: 'Change database every hour instead of once every day',
      correct: false,
      why: 'Shorter turns do spread each day’s clicks over all four databases. At any single moment one database still owns the current hour. During the peak that one gets all 4,000 clicks a second.',
      flow: {
        label: 'With hourly turns, one database still takes every click of the peak hour',
        w: 24,
        h: 12,
        nodes: [shop, api, { ...d1, tone: 'hot' }, d2, d3, d4],
        hops: [
          { at: 'api', note: 'The API now picks by the hour of the day.', tag: { api: 'by hour' } },
          { from: 'api', to: 'd4', label: 'last hour', kind: 'data', note: 'During the previous hour, everything went to database 4.', tag: { d4: 'now idle' } },
          { from: 'api', to: 'd1', label: 'all 4,000/s', kind: 'data', note: 'This hour it all goes to database 1. The overload has only moved.', tag: { d1: '4,000/s' } },
        ],
      },
    },
  ],
  explainSimply:
    'Four cashiers take turns, one per day, so one has a huge queue while three rest. Send shoppers to a till by the last digit of their card number instead, and all four queues move at once.',
  costs:
    'A question about one day now has to ask all four databases and combine the answers. Old clicks can stay where they are if every query asks all four. Adding a fifth database later moves most visitors to a new home, so plan that before you need it.',
  lesson: { track: 'system-design', slug: 'sharding' },
  bottleneck: 'd1',
};
