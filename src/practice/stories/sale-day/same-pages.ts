import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', sub: 'CPU 40%', x: 8, y: 4, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 4, kind: 'db' };

export const samePages: Scenario = {
  id: 'same-pages',
  title: 'Everyone wants the same deal',
  situation:
    'A "deal of the day" banner goes live and product pages get 2,400 views a second, mostly of a few sale products. The deal itself gets more views than all the others together. Postgres can do about 2,500 reads a second and is nearly full, while the twelve API servers are at 40% CPU.',
  question: 'The database is close to falling over. What do you do first?',
  problem: {
    label: 'Every product page view makes the database read the same few products again',
    w: 24,
    h: 10.5,
    nodes: [shoppers, api, db],
    hops: [
      { from: 'shop', to: 'api', label: '2,400 views/s', note: 'Shoppers keep opening the same few sale products.' },
      { from: 'api', to: 'db', label: 'SELECT product', note: 'Every view runs the same query again.' },
      { at: 'db', note: 'The database reads the same rows 2,400 times a second, close to its limit.', set: { db: 'hot' }, tag: { db: '96% busy' } },
      { from: 'db', to: 'api', label: 'same row', kind: 'response', note: 'The answer is the same as a moment ago.' },
    ],
  },
  options: [
    {
      id: 'add-servers',
      text: 'Add more API servers',
      correct: false,
      why: 'More API servers help when the API is the busy part, and these were at 40%. Every view still asks the database for the same row, so the database has exactly as much to do.',
      flow: {
        label: 'A second group of API servers sends the same reads to the same database',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...db, tone: 'hot' }, { ...api, id: 'api2', label: 'more servers', sub: 'new', y: 7.5 }],
        hops: [
          { from: 'shop', to: ['api', 'api2'], label: 'views', note: 'The views are now shared between more servers.' },
          { from: 'api', to: 'db', label: 'SELECT product', note: 'The old servers still ask the database for every view.' },
          { from: 'api2', to: 'db', label: 'SELECT product', note: 'So do the new ones.', tag: { db: '96% busy' } },
          { from: 'db', to: 'api', label: 'slow', kind: 'error', note: 'The database is just as full, and holds more open connections.' },
        ],
      },
    },
    {
      id: 'shard',
      text: 'Shard the database: split products across two Postgres servers',
      correct: false,
      why: 'Sharding helps when data or writes outgrow one machine, and it does take some reads off the first server. But the deal of the day lives on one shard, so that shard still gets most of the flood. Splitting a live database in the middle of a sale is also a big, risky job.',
      flow: {
        label: 'Products are split across two database shards, and the shard holding the deal stays busy',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...db, sub: 'shard 1', tone: 'hot' }, { ...db, id: 'shard2', sub: 'shard 2', y: 8.5 }],
        hops: [
          { from: 'db', to: 'shard2', label: 'move half', kind: 'data', note: 'Half of the products move to a second database. This takes careful work.' },
          { from: 'shop', to: 'api', label: '2,400 views/s', note: 'The same shoppers arrive.' },
          { from: 'api', to: 'db', label: 'the deal', note: 'Every view of the deal goes to the one shard that holds it.', tag: { db: '80% busy' } },
          { from: 'api', to: 'shard2', label: 'other products', note: 'The second shard gets only the quieter products.', tag: { shard2: '16% busy' } },
        ],
      },
    },
    {
      id: 'cache',
      text: 'Cache product data for a short time, for example 30 seconds',
      correct: true,
      why: 'The same answer is now worked out once and reused, so most views never reach the database. If 9 in 10 views are answered by the cache, the database drops from 2,400 reads a second to about 240.',
      flow: {
        label: 'The API reads products from a cache first, so only a tenth of the views reach the database',
        w: 24,
        h: 10.5,
        nodes: [shoppers, api, { ...db, tone: 'hot' }, { id: 'cache', label: 'cache', sub: '30 s expiry', x: 19, y: 1, kind: 'cache' }],
        hops: [
          { from: 'shop', to: 'api', label: '2,400 views/s', note: 'The same shoppers arrive.' },
          { from: 'api', to: 'cache', label: 'get product', note: 'The API asks the cache first.' },
          { from: 'api', to: 'db', label: 'on a miss', note: 'Only when the cache has nothing does it read the database and save the result.' },
          { from: 'cache', to: 'api', label: 'hit (9 in 10)', kind: 'response', note: 'Most views are now answered here in about a millisecond.', set: { cache: 'good' }, tag: { cache: '90% hits' } },
          { at: 'db', note: 'The database now does about 240 reads a second.', set: { db: 'good' }, tag: { db: '10% busy' } },
        ],
      },
    },
  ],
  explainSimply:
    'If a hundred people ask a shop assistant the price of the same kettle, the assistant does not walk to the stockroom each time. They write the price on a card at the counter and replace the card now and then.',
  costs:
    'Shoppers can see a price or stock level up to 30 seconds old unless you delete the entry when it changes. The database must also survive a cold or expired cache, when many requests miss at once.',
  lesson: { track: 'system-design', slug: 'caching' },
  bottleneck: 'db',
};
