import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const bots: FlowNode = { id: 'bots', label: 'bots', x: 0.3, y: 4, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 9, y: 4, w: 4.5, h: 2, kind: 'server' };
const redis: FlowNode = { id: 'redis', label: 'Redis', x: 18.5, y: 1, w: 4.5, h: 2, kind: 'cache' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '6,000 lookups/s', x: 18.5, y: 7.5, w: 4.5, h: 2, kind: 'db' };

export const madeUpCodes: Scenario = {
  id: 'made-up-codes',
  title: 'Millions of links that never existed',
  situation:
    'Bots are trying 20,000 invented codes a second, almost never the same one twice, from thousands of addresses. None is in Redis, so each asks Postgres, which can do about 6,000 lookups a second; `code` is the primary key, so every lookup already uses its index. You have about 5 million real links.',
  question: 'How do you stop these requests from swamping the database?',
  problem: {
    label: 'Invented codes miss Redis every time and pile up on Postgres',
    w: 24,
    h: 10,
    nodes: [bots, api, redis, db],
    hops: [
      { from: 'bots', to: 'api', label: '20,000/s', note: 'Each request asks for a code that was never made.' },
      { from: 'api', to: 'redis', label: 'find code', note: 'Redis holds only real links, so it finds nothing.', tag: { redis: 'all misses' } },
      { from: 'api', to: 'db', label: 'find code', kind: 'data', note: 'Every miss goes on to Postgres, far beyond what it can do.', set: { db: 'hot' }, tag: { db: 'overloaded' } },
      { from: 'db', to: 'api', label: 'no such code', kind: 'data', note: 'All that work only finds that there is nothing to find.' },
    ],
  },
  options: [
    {
      id: 'longer-ttl',
      text: 'Keep real links in Redis for a week instead of an hour',
      correct: false,
      why: 'A longer lifetime raises the hit rate for real links that are opened now and then. An invented code was never in Redis, however long real ones stay. Saving each “not found” would not help either, since the codes hardly repeat.',
      flow: {
        label: 'Real links stay longer in Redis, but invented codes still miss and reach Postgres',
        w: 24,
        h: 10,
        nodes: [bots, api, redis, { ...db, tone: 'hot' }],
        hops: [
          { at: 'redis', note: 'Real links now stay for a week.', tag: { redis: 'longer life' } },
          { from: 'bots', to: 'api', label: '20,000/s', note: 'The bots carry on.' },
          { from: 'api', to: 'redis', label: 'find code', note: 'Their codes were never stored, so they still miss.' },
          { from: 'api', to: 'db', label: 'find code', kind: 'data', note: 'Postgres gets the same load.', tag: { db: 'overloaded' } },
        ],
      },
    },
    {
      id: 'bloom',
      text: 'Turn most unknown codes away with a small Bloom filter',
      correct: true,
      why: 'A Bloom filter answers “definitely not” or “maybe”, and at about 10 bits a code 5 million codes need about 6 MB. Keep one in Redis for all API servers. First add each new code to it before handing the link out, then fill in the old codes from Postgres, and only then start turning codes away. About 1 in 100 invented codes still gets through, some 200 a second.',
      flow: {
        label: 'A filter in Redis rejects most invented codes before they reach Postgres',
        w: 24,
        h: 10,
        nodes: [bots, api, redis, { ...db, tone: 'hot' }],
        hops: [
          { from: 'db', to: 'redis', label: 'fill filter', kind: 'data', note: 'Every real code is added to the filter once.', tag: { redis: 'holds filter' } },
          { from: 'bots', to: 'api', label: '20,000/s', note: 'The bots carry on.' },
          { from: 'api', to: 'redis', label: 'possible?', note: 'A single 0 bit proves that the code does not exist.' },
          { from: 'api', to: 'bots', label: '404', kind: 'response', note: 'About 99 in 100 are answered here.' },
          { from: 'api', to: 'db', label: 'about 200/s', kind: 'data', note: 'A “maybe” is still checked in Postgres, which copes easily.', set: { db: 'good' }, tag: { db: 'light load' } },
        ],
      },
    },
    {
      id: 'more-index',
      text: 'Add another index on the code column to speed lookups',
      correct: false,
      why: 'An index is the first fix when a lookup has to scan the whole table. This lookup already uses the primary key’s index. A second one on the same column adds work to every new link and leaves all 20,000 requests arriving.',
      flow: {
        label: 'A second index changes nothing for lookups, and every invented code still reaches Postgres',
        w: 24,
        h: 10,
        nodes: [bots, api, redis, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'A second index is built beside the first.', tag: { db: 'two indexes' } },
          { from: 'bots', to: 'api', label: '20,000/s', note: 'The bots carry on.' },
          { from: 'api', to: 'db', label: 'find code', kind: 'data', note: 'Each lookup costs about what it did before.', tag: { db: 'overloaded' } },
          { from: 'db', to: 'api', label: 'no such code', kind: 'data', note: 'The queue of lookups keeps growing.' },
        ],
      },
    },
  ],
  explainSimply:
    'A receptionist gets endless calls for people who do not work there and walks to the records room each time. A short checklist on the desk can say “certainly not here” at once. Only the “possibly” calls need the walk.',
  costs:
    'A code missing from the filter is a real link that returns 404, so every way of making links must add to it, and if Redis loses it you must skip the check until it is rebuilt. Codes cannot be removed, and the bots still use your API servers and Redis.',
  lesson: { track: 'generic-cs', slug: 'bloom-filters' },
  bottleneck: 'db',
};
