import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API servers', x: 0.3, y: 4.5, w: 4.5, h: 2, kind: 'server' };
const old: FlowNode = { id: 'old', label: 'cache 1 to 4', x: 10, y: 1, w: 4.5, h: 2, kind: 'cache' };
const added: FlowNode = { id: 'added', label: 'cache 5', x: 10, y: 8, w: 4.5, h: 2, kind: 'cache' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: '6,000 lookups/s', x: 19, y: 4.5, w: 4.5, h: 2, kind: 'db' };

export const fifthCache: Scenario = {
  id: 'fifth-cache',
  title: 'More cache, fewer hits',
  situation:
    'The API picks a link’s cache server with `hash(code) mod N`, and adding a fifth server cut the hit rate from 95% to 19%. Redirects run at 20,000 a second day and night, and Postgres can do about 6,000 lookups a second. The cache has refilled, but you will need a sixth server next month.',
  question: 'What do you change so that adding the next server does not do this again?',
  problem: {
    label: 'After the fifth cache server joins, most codes are looked for on a different server and Postgres is flooded',
    w: 24,
    h: 11,
    nodes: [api, old, added, db],
    hops: [
      { at: 'api', note: 'The sum changes from `mod 4` to `mod 5`, so 80% of codes get a new server.', tag: { api: 'new sums' } },
      { from: 'api', to: 'added', label: 'find code', note: 'The new server is empty.', tag: { added: 'empty' } },
      { from: 'api', to: 'old', label: 'find code', note: 'The old servers are asked for codes they never held.', tag: { old: 'mostly misses' } },
      { from: 'api', to: 'db', label: '16,200/s', kind: 'data', note: 'All those misses land on a database that can do 6,000.', set: { db: 'down' }, tag: { db: 'flooded' } },
    ],
  },
  options: [
    {
      id: 'at-night',
      text: 'Add the sixth server in the quietest hour of the night',
      correct: false,
      why: 'Quiet hours are a good time for changes when traffic really drops. Here it stays at 20,000 a second all night. Going from five to six with `mod` moves about 83% of codes, so the database is flooded at any hour.',
      flow: {
        label: 'Adding the server at night moves most codes while traffic is as high as ever',
        w: 24,
        h: 11,
        nodes: [api, old, { ...added, label: 'cache 6' }, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'At night the sum changes from `mod 5` to `mod 6`.', tag: { api: 'new sums' } },
          { from: 'api', to: 'added', label: 'find code', note: 'The sixth server starts empty.', tag: { added: 'empty' } },
          { from: 'api', to: 'db', label: 'about 17,000/s', kind: 'data', note: 'The night traffic is the same, and so is the flood.', set: { db: 'down' }, tag: { db: 'flooded' } },
        ],
      },
    },
    {
      id: 'two-at-once',
      text: 'Add two servers together, so that each one takes less',
      correct: false,
      why: 'More servers help when the cache is short of memory or power. The trouble is how many codes move, and going from five to seven with `mod` moves about 86% of them. That is worse than adding one.',
      flow: {
        label: 'Adding two servers moves even more codes and floods Postgres',
        w: 24,
        h: 11,
        nodes: [api, old, { ...added, label: 'cache 6 and 7' }, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The sum changes from `mod 5` to `mod 7`.', tag: { api: 'new sums' } },
          { from: 'api', to: 'added', label: 'find code', note: 'Two empty servers join.', tag: { added: 'both empty' } },
          { from: 'api', to: 'old', label: 'find code', note: 'Most codes on the old servers are now looked for elsewhere.' },
          { from: 'api', to: 'db', label: 'about 17,000/s', kind: 'data', note: 'Even more lookups miss than last time.', set: { db: 'down' }, tag: { db: 'flooded' } },
        ],
      },
    },
    {
      id: 'ring',
      text: 'Place servers and codes on a hash ring, with many points',
      correct: true,
      why: 'On a ring, a joining server takes codes only from its neighbours: about 1 in 6 here, so Postgres sees about 4,200 lookups a second. Many points per server keep the shares even. Changing to the ring also moves most codes, so do it before the new server arrives, a tenth of them at a time, and let the cache refill after each step.',
      flow: {
        label: 'With a hash ring the new server takes about a sixth of the codes and Postgres stays within its limit',
        w: 24,
        h: 11,
        nodes: [api, old, { ...added, label: 'cache 5 and 6' }, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'First the five servers go onto the ring, a tenth of the codes at a time.', tag: { api: 'uses the ring' } },
          { from: 'api', to: 'added', label: 'join the ring', note: 'Later the sixth server takes a share from each neighbour.', tag: { added: 'sixth added' } },
          { from: 'api', to: 'old', label: 'find code', note: 'About five codes in six stay where they were.' },
          { from: 'api', to: 'db', label: 'about 4,200/s', kind: 'data', note: 'The extra misses fit within 6,000 while the new server fills.', set: { db: 'good' }, tag: { db: 'copes' } },
        ],
      },
    },
  ],
  explainSimply:
    'Coats are hung by ticket number shared out over the pegs, so one new peg means nearly every coat moves. Instead, each peg looks after a stretch of numbers on a round dial. A new peg takes over part of a stretch or two, and the other coats stay put.',
  costs:
    'The code that picks a server is more involved, and every API server must use the same list of points. Some codes still move on each change, and a server that dies still loses the entries it held. Redis Cluster offers a similar idea with fixed slots.',
  lesson: { track: 'system-design', slug: 'consistent-hashing' },
  bottleneck: 'db',
};
