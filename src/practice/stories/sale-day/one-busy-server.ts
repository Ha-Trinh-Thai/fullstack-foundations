import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 12.2, y: 3.5, sub: '500 req/s max', kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.5, y: 3.5, kind: 'db' };

export const oneBusyServer: Scenario = {
  id: 'one-busy-server',
  title: 'The sale starts and the shop crawls',
  situation:
    'The sale has just opened and 700 requests a second are arriving. The shop runs one API server, which can handle about 500 a second, and its CPU is at 100%. Postgres is at 20% and answers every query quickly.',
  question: 'Pages are timing out. What do you do first?',
  problem: {
    label: 'Shoppers send 700 requests a second to one API server at full CPU, while the database stays mostly idle',
    w: 24,
    h: 10,
    nodes: [shoppers, api, db],
    hops: [
      { from: 'shop', to: 'api', label: '700 req/s', note: 'The sale opens and everyone arrives at once.' },
      { at: 'api', note: 'The server can finish about 500 a second, so the rest wait in a queue.', set: { api: 'hot' }, tag: { api: 'CPU 100%' } },
      { from: 'api', to: 'db', label: 'queries', kind: 'data', note: 'The database answers at once. It has plenty of room.', tag: { db: '20% busy' } },
      { from: 'api', to: 'shop', label: 'timeout', kind: 'error', note: 'Queued requests wait so long that shoppers give up.' },
    ],
  },
  options: [
    {
      id: 'db-replica',
      text: 'Add a read replica of the database',
      correct: false,
      why: 'A replica helps when the database is busy answering reads. It also gives you a second copy of the data. Here Postgres was only 20% busy, and the API server is still at 100%.',
      flow: {
        label: 'A database replica is added, but the single API server stays at full CPU',
        w: 24,
        h: 10.5,
        nodes: [shoppers, { ...api, tone: 'hot' }, db, { id: 'replica', label: 'replica', x: 19.5, y: 8.2, kind: 'db' }],
        hops: [
          { from: 'db', to: 'replica', label: 'copy data', kind: 'data', note: 'A second database now keeps a copy of the first.' },
          { from: 'shop', to: 'api', label: '700 req/s', note: 'The same traffic still goes to the same single server.', tag: { api: 'CPU 100%' } },
          { from: 'api', to: 'replica', label: 'some reads', kind: 'data', note: 'Some reads move to the replica. The database was never the slow part.', tag: { db: '10% busy', replica: '10% busy' } },
          { from: 'api', to: 'shop', label: 'timeout', kind: 'error', note: 'The server still cannot keep up, so shoppers still give up.' },
        ],
      },
    },
    {
      id: 'add-servers',
      text: 'Add a second API server behind a load balancer',
      correct: true,
      why: 'The API server was the part that ran out of CPU, and a second one doubles that capacity to about 1,000 requests a second. A bigger machine would also work and is often the simplest first move. Of these three choices, this is the only one that adds CPU where it ran out.',
      flow: {
        label: 'A load balancer shares 700 requests a second between two API servers, each at 70 percent',
        w: 24,
        h: 10,
        nodes: [
          shoppers,
          { id: 'lb', label: 'balancer', x: 6, y: 3.5, w: 3.4, h: 2, kind: 'pattern' },
          { ...api, tone: 'hot' },
          { ...api, id: 'api2', label: 'API server 2', y: 7 },
          db,
        ],
        hops: [
          { from: 'shop', to: 'lb', label: '700 req/s', note: 'Traffic now arrives at a load balancer.' },
          { from: 'lb', to: ['api', 'api2'], label: '350 each', note: 'The balancer shares the requests between two servers.' },
          { at: ['api', 'api2'], note: '350 out of 500 is 70% busy, so each has some room left.', set: { api: 'good', api2: 'good' }, tag: { api: '70% busy', api2: '70% busy' } },
          { from: 'api', to: 'db', label: 'queries', kind: 'data', note: 'The database now gets queries for 700 requests a second instead of 500. It is busier, but still has plenty of room.', tag: { db: '28% busy' } },
        ],
      },
    },
    {
      id: 'restart',
      text: 'Restart the API server to clear the queue of waiting requests',
      correct: false,
      why: 'A restart can clear a stuck process or a memory leak. This server is not stuck: it is doing as much work as it can. After the restart the same 700 requests a second come back.',
      flow: {
        label: 'The API server restarts, the site goes dark for a moment, and then the server is at full CPU again',
        w: 24,
        h: 10,
        nodes: [shoppers, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'api', note: 'The server restarts. Requests it was working on are lost.', set: { api: 'down' }, tag: { api: 'restarting' } },
          { from: 'shop', to: 'api', label: '700 req/s', kind: 'error', note: 'While it is down, nobody gets a page at all.' },
          { at: 'api', note: 'It comes back, and the queue fills up again within seconds.', set: { api: 'hot' }, tag: { api: 'CPU 100%' } },
          { from: 'api', to: 'shop', label: 'timeout', kind: 'error', note: 'You are back where you started, with some lost orders on top.' },
        ],
      },
    },
  ],
  explainSimply:
    'A shop with one cashier has a queue out of the door. The stockroom is quiet, so a bigger stockroom will not help. Open a second till and put someone at the door to send people to each one.',
  costs:
    'You now pay for and look after more servers plus a load balancer. Every server must be able to handle any request, so nothing important can live only in one server’s memory.',
  lesson: { track: 'system-design', slug: 'vertical-horizontal' },
  bottleneck: 'api',
};
