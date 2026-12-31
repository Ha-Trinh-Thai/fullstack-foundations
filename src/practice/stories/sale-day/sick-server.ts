import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const lb: FlowNode = { id: 'lb', label: 'balancer', x: 7, y: 3.5, w: 3.4, h: 2, kind: 'pattern' };
const api: FlowNode = { id: 'api', label: 'API server 1', x: 15, y: 1, kind: 'server' };
const api2: FlowNode = { id: 'api2', label: 'API server 2', x: 15, y: 6, kind: 'server' };

export const sickServer: Scenario = {
  id: 'sick-server',
  title: 'Every other click fails',
  situation:
    'Late in the evening 400 requests a second arrive, and the balancer gives them to your two API servers in turn. Server 2 restarted with a wrong database password, so it has never connected, and it replies with an error within 5 milliseconds. Server 1 is fine and answers in about 100 milliseconds, and one server can handle 500 a second.',
  question: 'Half of all requests fail. What do you change first?',
  problem: {
    label: 'The balancer keeps sending half of the requests to a server that answers every one with an error',
    w: 24,
    h: 10,
    nodes: [shoppers, lb, api, api2],
    hops: [
      { from: 'shop', to: 'lb', label: '400 req/s', note: 'Shoppers arrive as usual.' },
      { from: 'lb', to: 'api', label: '200 req/s', note: 'Server 1 answers its half properly.' },
      { from: 'lb', to: 'api2', label: '200 req/s', note: 'Server 2 is running, so the balancer treats it like any other.', set: { api2: 'down' }, tag: { api2: 'no database' } },
      { from: 'api2', to: 'lb', label: 'error in 5 ms', kind: 'error', note: 'It fails each request almost at once.' },
      { from: 'lb', to: 'shop', label: 'half fail', kind: 'error', note: 'One request in two comes back as an error.', set: { shop: 'hot' } },
    ],
  },
  options: [
    {
      id: 'third-server',
      text: 'Add a third API server so the broken one gets less traffic',
      correct: false,
      why: 'Another healthy server adds room, which helps when servers are full. Taking turns between three still gives server 2 one request in three. It fails fewer shoppers, but it keeps failing them.',
      flow: {
        label: 'With three servers the broken one still receives a third of the requests',
        w: 24,
        h: 13,
        nodes: [shoppers, lb, api, { ...api2, tone: 'down' }, { ...api, id: 'api3', label: 'API server 3', y: 10.5 }],
        hops: [
          { from: 'shop', to: 'lb', label: '400 req/s', note: 'The same shoppers arrive.' },
          { from: 'lb', to: ['api', 'api3'], label: '133 each', note: 'Two servers answer properly.' },
          { from: 'lb', to: 'api2', label: '133 req/s', note: 'The third share still goes to the broken one.', tag: { api2: 'still in' } },
          { from: 'lb', to: 'shop', label: '1 in 3 fail', kind: 'error', note: 'Better than half, but far from fixed.', set: { shop: 'hot' } },
        ],
      },
    },
    {
      id: 'health-check',
      text: 'Have the balancer test each server and skip any that fails',
      correct: true,
      why: 'The balancer calls a health address every 5 seconds and drops a server after 2 failures, so server 2 is out in about 10 seconds. A server should pass only once it has loaded its settings and connected to the database since starting. Do not query the database on every check, or one slow database would fail both servers at once. Server 2 still needs the right password; the check limits the harm from this fault and the next one like it.',
      flow: {
        label: 'The broken server fails its health check, is taken out, and server 1 takes all the requests',
        w: 24,
        h: 10,
        nodes: [shoppers, lb, api, { ...api2, tone: 'down' }],
        hops: [
          { from: 'lb', to: ['api', 'api2'], label: 'healthy?', kind: 'event', note: 'The balancer asks each server on a timer.' },
          { from: 'api2', to: 'lb', label: 'no', kind: 'error', note: 'Server 2 never connected to the database, so it says no.' },
          { at: 'lb', note: 'After two failures in a row it stops sending server 2 anything.', tag: { api2: 'taken out' } },
          { from: 'lb', to: 'api', label: '400 req/s', note: 'Server 1 takes it all, at 80% of what it can handle.', tag: { api: '80% busy' } },
          { from: 'lb', to: 'shop', label: 'pages', kind: 'response', note: 'The errors stop.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'least-connections',
      text: 'Have the balancer pick the server with fewest open connections',
      correct: false,
      why: 'That rule works well when some requests take far longer than others on healthy servers. Here the broken server finishes in 5 ms instead of 100, so its place is free again far sooner. It now attracts most of the traffic.',
      flow: {
        label: 'The fast-failing server usually looks least busy, so it receives most requests',
        w: 24,
        h: 10,
        nodes: [shoppers, lb, api, { ...api2, tone: 'down' }],
        hops: [
          { from: 'lb', to: 'api', label: 'a few', note: 'Server 1 takes 100 ms, so each request it gets stays open that long.', tag: { api: '2 open' } },
          { from: 'api2', to: 'lb', label: 'error in 5 ms', kind: 'error', note: 'Server 2 is done in 5 ms, so its place is free again almost at once.', tag: { api2: '0 open' } },
          { from: 'lb', to: 'api2', label: 'most requests', note: 'So it usually has the fewest open requests, and the balancer sends it the next one.' },
          { from: 'lb', to: 'shop', label: 'most fail', kind: 'error', note: 'More shoppers get errors than before.', set: { shop: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'One of two cashiers says “sorry, cannot help” to everyone, yet the person at the door keeps sending every second customer there. Someone needs to check that each till works, and stop sending people to one that does not.',
  costs:
    'A few requests still fail in the 10 seconds before the server is taken out, and server 1 has little spare room until you repair server 2. This check does not notice a fault that starts after a server has connected, so also alert on error rates.',
  lesson: { track: 'system-design', slug: 'load-balancing' },
  bottleneck: 'shop',
};
