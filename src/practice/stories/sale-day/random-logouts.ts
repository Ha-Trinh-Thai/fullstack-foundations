import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const lb: FlowNode = { id: 'lb', label: 'balancer', x: 6, y: 3, w: 3.4, h: 2, kind: 'pattern' };
const api: FlowNode = { id: 'api', label: 'API server 1', x: 12.2, y: 1, kind: 'server' };
const api2: FlowNode = { id: 'api2', label: 'API server 2', x: 12.2, y: 5, kind: 'server' };

export const randomLogouts: Scenario = {
  id: 'random-logouts',
  title: 'Shoppers are logged out at random',
  situation:
    'The shop now runs two API servers behind a load balancer, and speed is fine again. But shoppers say they log in, click once or twice, and see the login page again. It never happened while there was only one server.',
  question: 'Support is filling up with complaints. What do you do first?',
  problem: {
    label: 'A shopper logs in on server 1, the next request goes to server 2, and server 2 shows the login page',
    w: 24,
    h: 11.5,
    nodes: [shopper, lb, api, api2],
    hops: [
      { from: 'shop', to: 'lb', label: 'log in', note: 'A shopper logs in.' },
      { from: 'lb', to: 'api', label: 'log in', note: 'Server 1 gets the request and keeps the login in its own memory.', tag: { api: 'has login' } },
      { from: 'shop', to: 'lb', label: 'GET /cart', note: 'A moment later the shopper opens the cart.' },
      { from: 'lb', to: 'api2', label: 'GET /cart', note: 'This time the balancer picks server 2.', set: { api2: 'hot' }, tag: { api2: 'who is this?' } },
      { from: 'api2', to: 'lb', label: 'login page', kind: 'error', note: 'Server 2 sends the shopper back to the login page.' },
    ],
  },
  options: [
    {
      id: 'third-server',
      text: 'Add a third API server',
      correct: false,
      why: 'Another server adds capacity, which helps when servers are busy. These servers are keeping up fine. Each login still lives on one server only, so with three of them a random pick is wrong about two times in three.',
      flow: {
        label: 'A third server is added and even more requests reach a server without the login',
        w: 24,
        h: 11.5,
        nodes: [shopper, lb, api, api2, { ...api, id: 'api3', label: 'API server 3', y: 9 }],
        hops: [
          { from: 'shop', to: 'lb', label: 'log in', note: 'The shopper logs in again.' },
          { from: 'lb', to: 'api', label: 'log in', note: 'Only server 1 remembers this login.', tag: { api: 'has login' } },
          { from: 'lb', to: 'api2', label: 'GET /cart', note: 'Server 2 does not know the shopper.', set: { api2: 'hot' }, tag: { api2: 'who is this?' } },
          { from: 'lb', to: 'api3', label: 'GET /cart', note: 'The new server does not know the shopper either.', set: { api3: 'hot' }, tag: { api3: 'who is this?' } },
          { from: 'lb', to: 'shop', label: 'login page', kind: 'error', note: 'With equal sharing, about 2 in 3 requests now look logged out.' },
        ],
      },
    },
    {
      id: 'longer-sessions',
      text: 'Make login sessions last 30 days, so nobody has to log in again',
      correct: false,
      why: 'Longer sessions help when shoppers are logged out because time ran out. Here they are logged out seconds after logging in. Server 2 never had the session, however long server 1 keeps it.',
      flow: {
        label: 'Sessions last for 30 days, but server 2 still has never seen the login',
        w: 24,
        h: 11.5,
        nodes: [shopper, lb, api, api2],
        hops: [
          { from: 'lb', to: 'api', label: 'log in', note: 'Server 1 now keeps the login for 30 days.', tag: { api: '30 days' } },
          { from: 'shop', to: 'lb', label: 'GET /cart', note: 'The shopper opens the cart a few seconds later.' },
          { from: 'lb', to: 'api2', label: 'GET /cart', note: 'Server 2 still has nothing for this shopper.', set: { api2: 'hot' }, tag: { api2: 'who is this?' } },
          { from: 'api2', to: 'lb', label: 'login page', kind: 'error', note: 'Same login page as before.' },
        ],
      },
    },
    {
      id: 'shared-store',
      text: 'Keep sessions in one store that both servers share',
      correct: true,
      why: 'Both servers now read and write logins in one place, so it no longer matters which one gets a request. A server can also crash or restart without logging anyone out. Pinning each shopper to one server would be a quicker patch, but a crash would still log those shoppers out.',
      flow: {
        label: 'Server 1 saves the login in a shared session store and server 2 reads it from there',
        w: 24,
        h: 11.5,
        nodes: [shopper, lb, api, { ...api2, tone: 'hot' }, { id: 'store', label: 'session store', x: 19.5, y: 3, kind: 'cache' }],
        hops: [
          { from: 'lb', to: 'api', label: 'log in', note: 'The shopper logs in on server 1.' },
          { from: 'api', to: 'store', label: 'save session', kind: 'data', note: 'The login goes to the shared store, not into server memory.', set: { store: 'good' }, tag: { store: 'has login' } },
          { from: 'lb', to: 'api2', label: 'GET /cart', note: 'The next request lands on server 2.' },
          { from: 'api2', to: 'store', label: 'read session', kind: 'data', note: 'Server 2 looks the shopper up in the same store.' },
          { from: 'api2', to: 'lb', label: 'cart', kind: 'response', note: 'The cart appears. Any server can now serve anyone.', set: { api2: 'good', api: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'You hand your coat to one attendant, who remembers it in their head. Come back to a different attendant and they have never seen you. If they all hang coats on one numbered rack, any of them can help you.',
  costs:
    'Every request now makes one extra network call, about 1 ms. The session store is something new that must stay up, so it needs its own copies and monitoring.',
  lesson: { track: 'system-design', slug: 'stateless' },
  bottleneck: 'api2',
};
