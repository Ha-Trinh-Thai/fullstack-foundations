import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const sender: FlowNode = { id: 'sender', label: 'partner', sub: 'import script', x: 0.3, y: 3.5, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', sub: '1 GB memory', x: 9.5, y: 3.5, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'database', x: 19, y: 3.5, w: 4.2, h: 2, kind: 'db' };

export const giantBody: Scenario = {
  id: 'giant-body',
  title: 'One request, then a restart',
  situation:
    'A partner’s script sent one 300 MB JSON body to the product import route, and the API, which has 1 GB of memory, ran out and restarted, cutting off every other customer. The route uses `express.json({ limit: \'1gb\' })`, although the largest real import is 2 MB. Tests show that parsing a 300 MB body needs about 1.5 GB of memory, and the script now retries with three such bodies at once.',
  question: 'How do you keep requests like this from taking the API down?',
  problem: {
    label: 'The API reads and parses a 300 MB body and runs out of memory',
    w: 24,
    h: 9,
    nodes: [sender, api, db],
    hops: [
      { from: 'sender', to: 'api', label: '300 MB JSON', kind: 'data', note: 'The body is far bigger than any real import, but it is under the 1 GB limit.' },
      { at: 'api', note: 'The parser holds the whole body, turns it into text and then into objects.', set: { api: 'hot' }, tag: { api: 'needs 1.5 GB' } },
      { at: 'api', note: 'The server has only 1 GB, so the process dies before the route runs.', set: { api: 'down' }, tag: { api: 'restarting' } },
      { from: 'api', to: 'sender', label: 'cut off', kind: 'error', note: 'This request and everyone else’s are lost, and the script tries again.' },
    ],
  },
  options: [
    {
      id: 'size-limit',
      text: 'Refuse any body on this route that is larger than 5 MB',
      correct: true,
      why: 'With `limit: \'5mb\'`, `express.json` answers 413 as soon as the announced length is too big, without keeping the body in memory. A body that announces no length is cut off once it passes the limit. Real imports of 2 MB still fit.',
      flow: {
        label: 'The parser sees the announced length, refuses the body and keeps its memory free',
        w: 24,
        h: 9,
        nodes: [sender, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'sender', to: 'api', label: '300 MB JSON', kind: 'data', note: 'The same script sends the same request.' },
          { at: 'api', note: 'The announced length is over 5 MB, so the parser keeps none of it.', tag: { api: 'over limit' } },
          { from: 'api', to: 'sender', label: '413', kind: 'error', note: 'The partner learns that the body is too large.' },
          { from: 'api', to: 'db', label: 'other orders', kind: 'data', note: 'Everyone else is served as usual.', set: { api: 'good' }, tag: { api: 'memory fine' } },
        ],
      },
    },
    {
      id: 'more-memory',
      text: 'Give the API server 4 GB of memory in place of 1 GB',
      correct: false,
      why: 'More memory helps when normal traffic has outgrown the server. Here it would survive one 300 MB body, but three held at once can need about 4.5 GB, and the limit still allows bodies up to 1 GB. Whoever sends the request decides how much memory you need.',
      flow: {
        label: 'With 4 GB, one large body fits but three at once still fill the memory',
        w: 24,
        h: 9,
        nodes: [sender, { ...api, sub: '4 GB memory', tone: 'hot' }, db],
        hops: [
          { from: 'sender', to: 'api', label: '1 body', kind: 'data', note: 'One body now fits, using about 1.5 GB.' },
          { from: 'sender', to: 'api', label: '3 at once', kind: 'data', note: 'The script retries in parallel.', tag: { api: 'needs 4.5 GB' } },
          { at: 'api', note: 'The memory is full again.', set: { api: 'down' }, tag: { api: 'restarting' } },
          { from: 'api', to: 'sender', label: 'cut off', kind: 'error', note: 'Every request in progress is lost, as before.' },
        ],
      },
    },
    {
      id: 'schema-check',
      text: 'Check every field of an import against a strict schema',
      correct: false,
      why: 'A schema is worth having: it keeps wrong prices and unknown fields out of the database. It works on the parsed object, so the whole body has already been read and parsed when it starts. The memory is gone before the check can say no.',
      flow: {
        label: 'The process runs out of memory before the schema check is reached',
        w: 24,
        h: 9,
        nodes: [sender, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'api', note: 'A schema check is added after the JSON parser.', tag: { api: 'schema added' } },
          { from: 'sender', to: 'api', label: '300 MB JSON', kind: 'data', note: 'The parser runs first and takes the whole body.' },
          { at: 'api', note: 'The process dies while parsing, so the check never runs.', set: { api: 'down' }, tag: { api: 'restarting' } },
          { from: 'api', to: 'sender', label: 'cut off', kind: 'error', note: 'The outage looks just the same.' },
        ],
      },
    },
  ],
  explainSimply:
    'A post room that accepts a parcel of any size can be buried by one delivery. A sign at the door with a maximum size sends the huge one back before anyone carries it in.',
  costs:
    'An import that grows past 5 MB will be refused, so tell partners the limit and let them send batches. Many bodies of just under 5 MB at once can still add up, so this does not replace limits on how often a partner may call.',
  lesson: { track: 'frameworks', slug: 'ex-body-parsing' },
  bottleneck: 'api',
};
