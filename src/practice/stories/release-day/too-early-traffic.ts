import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const lb: FlowNode = { id: 'lb', label: 'load balancer', x: 0.3, y: 4, w: 4.4, h: 2, kind: 'plain' };
const api1: FlowNode = { id: 'api1', label: 'api-1', sub: 'old copy', x: 9.5, y: 0.5, w: 5, h: 2, kind: 'server' };
const api2: FlowNode = { id: 'api2', label: 'api-2', sub: 'new copy', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'catalogue', x: 19, y: 7.5, w: 4.5, h: 2, kind: 'db' };

export const tooEarlyTraffic: Scenario = {
  id: 'too-early-traffic',
  title: '30 seconds of errors',
  situation:
    'Each deploy brings about 30 seconds of errors, all from whichever copy of the API was just started. A new copy accepts connections after 1 second, but then needs about 30 seconds to load the product catalogue into memory. The load balancer sends it shoppers as soon as the process is running, and the deploy moves on to the next copy at the same point.',
  question: 'How do you get rid of these errors?',
  problem: {
    label: 'The load balancer sends shoppers to a new copy that is still loading the catalogue',
    w: 24,
    h: 10,
    nodes: [lb, api1, api2, db],
    hops: [
      { from: 'api2', to: 'db', label: 'load catalogue', kind: 'data', note: 'The new copy starts its 30 seconds of loading.', tag: { api2: 'loading' } },
      { from: 'lb', to: 'api2', label: 'GET /products', note: 'The process is running, so it gets shoppers at once.' },
      { from: 'api2', to: 'lb', label: 'error', kind: 'error', note: 'It has no catalogue to answer from yet.', set: { api2: 'hot' }, tag: { api2: 'errors' } },
    ],
  },
  options: [
    {
      id: 'readiness',
      text: 'Send it traffic only once a readiness check passes',
      correct: true,
      why: 'The new copy gets a check that answers "ready" only when the catalogue is loaded. Until then the load balancer sends it nothing and the deploy leaves the old copies running. A copy that never becomes ready stalls the deploy instead of taking shoppers.',
      flow: {
        label: 'The new copy gets shoppers only after its check says the catalogue is loaded',
        w: 24,
        h: 10,
        nodes: [lb, api1, api2, db],
        hops: [
          { from: 'api2', to: 'db', label: 'load catalogue', kind: 'data', note: 'The new copy starts loading.', tag: { api2: 'loading' } },
          { from: 'lb', to: 'api2', label: 'ready?', note: 'The answer is no, so no shopper is sent here.', tag: { api2: 'not ready' } },
          { from: 'lb', to: 'api1', label: 'GET /products', note: 'The old copy keeps serving in the meantime.' },
          { from: 'api2', to: 'lb', label: 'ready', kind: 'response', note: 'After about 30 seconds the check passes.', tag: { api2: 'loaded' } },
          { from: 'lb', to: 'api2', label: 'GET /products', note: 'Only now does it take shoppers, and the deploy moves on.', set: { api2: 'good' }, tag: { api2: 'serving' } },
        ],
      },
    },
    {
      id: 'restart-slow',
      text: 'Restart any copy that is slow or answers with errors',
      correct: false,
      why: 'An automatic restart helps a process that is stuck and cannot recover by itself. This one is busy loading and would be fine in 30 seconds. A restart throws that work away and begins the 30 seconds again, possibly for ever.',
      flow: {
        label: 'Each restart throws away the loading and the new copy never finishes',
        w: 24,
        h: 10,
        nodes: [lb, api1, { ...api2, tone: 'hot' }, db],
        hops: [
          { from: 'lb', to: 'api2', label: 'GET /products', note: 'A shopper reaches the loading copy.' },
          { from: 'api2', to: 'lb', label: 'error', kind: 'error', note: 'The rule sees an error and restarts the copy.' },
          { at: 'api2', note: 'Loading starts again from nothing.', set: { api2: 'down' }, tag: { api2: 'restarting' } },
          { from: 'api2', to: 'db', label: 'load again', kind: 'data', note: 'Shoppers arrive before it is done, and it is restarted again.', tag: { api2: 'restart loop' } },
        ],
      },
    },
    {
      id: 'more-copies',
      text: 'Run twice as many copies, so each takes fewer visits',
      correct: false,
      why: 'More copies help when the running ones are overloaded, and a loading copy would then get a smaller share of shoppers. It still gets a share before it can answer. And there are now four copies to replace, each with its own 30 seconds.',
      flow: {
        label: 'With four copies a loading one gets fewer shoppers but still answers them with errors',
        w: 24,
        h: 10,
        nodes: [lb, api1, api2, db],
        hops: [
          { at: 'lb', note: 'Four copies share the traffic.', tag: { lb: '4 copies' } },
          { from: 'api2', to: 'db', label: 'load catalogue', kind: 'data', note: 'Loading takes 30 seconds as before.', tag: { api2: 'loading' } },
          { from: 'lb', to: 'api2', label: 'GET /products', note: 'The new copy still gets its share at once.' },
          { from: 'api2', to: 'lb', label: 'error', kind: 'error', note: 'A smaller share fails, but it still fails.', set: { api2: 'hot' }, tag: { api2: 'errors' } },
        ],
      },
    },
  ],
  explainSimply:
    'A café has unlocked its door, but the coffee machine is still warming up. You keep the sign on "closed" until the first cup can really be made.',
  costs:
    'Each deploy now takes at least 30 seconds longer per copy, and the other copies must carry the traffic meanwhile. The check has to test the right thing: one that says yes before the catalogue is loaded changes nothing.',
  lesson: { track: 'devops', slug: 'k8s-rolling-updates' },
  bottleneck: 'api2',
};
