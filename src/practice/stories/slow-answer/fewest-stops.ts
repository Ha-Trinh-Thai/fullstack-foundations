import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shop: FlowNode = { id: 'shop', label: 'warehouse', x: 0.3, y: 3, w: 4, h: 2, kind: 'plain' };
const finder: FlowNode = { id: 'finder', label: 'route code', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'server' };
const map: FlowNode = { id: 'map', label: 'depot map', sub: '200 depots', x: 19, y: 3, w: 4.2, h: 2, kind: 'plain' };

export const fewestStops: Scenario = {
  id: 'fewest-stops',
  title: 'The parcel route that never arrives',
  situation:
    'Parcels travel between 200 depots joined by 500 two-way roads, and the code must find a route from the warehouse to a given depot with the fewest stops. It follows each route, never visiting a depot twice on it, until it arrives or gets stuck, then backs up to try another, and keeps the best. After an hour it has still not finished.',
  question: 'How should the code search for that route?',
  problem: {
    label: 'The code follows every possible route to its end before it can name the best one',
    w: 24,
    h: 10.5,
    nodes: [shop, finder, map],
    hops: [
      { from: 'shop', to: 'finder', label: 'route to T?', note: 'A parcel needs the route with the fewest stops to depot T.' },
      { from: 'finder', to: 'map', label: 'road by road', note: 'It drives one route as far as it can go, even if that is very far.' },
      { from: 'map', to: 'finder', label: 'one route', kind: 'response', note: 'Then it backs up, changes one road and drives to the end again.' },
      { at: 'finder', note: 'The number of possible routes is enormous, far beyond millions.', set: { finder: 'hot' }, tag: { finder: 'still going' } },
    ],
  },
  options: [
    {
      id: 'rings',
      text: 'Widen the search one road at a time from the start',
      correct: true,
      why: 'This is breadth-first search: all depots one road away, then all two away, and so on, with a queue. A depot is marked when it joins the queue, so each is handled once, about 1,200 small steps here. The first time the goal is reached, no route with fewer roads exists.',
      flow: {
        label: 'The search spreads out ring by ring and reaches the goal first by a route with the fewest roads',
        w: 24,
        h: 10.5,
        nodes: [shop, { ...finder, tone: 'hot' }, map, { id: 'queue', label: 'queue', sub: 'next to check', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'queue' }],
        hops: [
          { from: 'shop', to: 'finder', label: 'route to T?', note: 'The same parcel is planned again.' },
          { from: 'finder', to: 'map', label: '1 road away', note: 'It lists the neighbours of the warehouse first.' },
          { from: 'finder', to: 'queue', label: 'mark and queue', kind: 'data', note: 'Each new depot is marked and remembers which depot led to it.' },
          { from: 'finder', to: 'map', label: 'then 2 away', note: 'Only when one ring is done does it move on to the next.', tag: { finder: 'each depot once' } },
          { from: 'finder', to: 'shop', label: 'route to T', kind: 'response', note: 'Following those notes back from T gives the route.', set: { finder: 'good' }, tag: { finder: '1,200 steps' } },
        ],
      },
    },
    {
      id: 'never-twice',
      text: 'Never enter a depot twice in the whole search',
      correct: false,
      why: 'This stops the explosion, and is fine when any route at all will do. But a depot first reached by a long way round stays closed to a shorter way found later. The answer can have more stops than needed.',
      flow: {
        label: 'A depot taken by a long route is closed to the short one, so a longer route is returned',
        w: 24,
        h: 10.5,
        nodes: [shop, { ...finder, tone: 'hot' }, map],
        hops: [
          { from: 'finder', to: 'map', label: 'via A, B, C', note: 'The first road tried reaches depot C the long way, through A and B.' },
          { at: 'finder', note: 'C is now closed, although a road goes straight from the warehouse to C.', tag: { finder: 'C closed' } },
          { from: 'map', to: 'finder', label: 'A-B-C-T', kind: 'response', note: 'It reaches T with four roads.' },
          { from: 'finder', to: 'shop', label: '4 roads', kind: 'error', note: 'The route through C alone needs only two.', tag: { shop: 'too long' } },
        ],
      },
    },
    {
      id: 'nearest-goal',
      text: 'Drive toward the goal and take the first route',
      correct: false,
      why: 'Heading toward the goal often finds a sensible route quickly. But fewest stops is not the same as looking closest: a long road that first leads away may skip many depots. Taking the first route found this way gives no promise.',
      flow: {
        label: 'Always heading for the nearest depot takes many short hops and misses a long road',
        w: 24,
        h: 10.5,
        nodes: [shop, { ...finder, tone: 'hot' }, map],
        hops: [
          { from: 'finder', to: 'map', label: 'closest next', note: 'From each depot it picks the neighbour nearest to T on the map.' },
          { at: 'finder', note: 'A long motorway link that starts in the other direction is passed over.', tag: { finder: 'motorway skipped' } },
          { from: 'map', to: 'finder', label: 'many short hops', kind: 'response', note: 'It arrives through a chain of small depots.' },
          { from: 'finder', to: 'shop', label: 'extra stops', kind: 'error', note: 'The parcel changes vans more often than it had to.', tag: { shop: 'not fewest' } },
        ],
      },
    },
  ],
  explainSimply:
    'To find the friend-of-a-friend link to someone, ask all your friends first, then all of their friends, and so on. The first time the name turns up, there is no shorter chain.',
  costs:
    'It keeps a queue and a note for every depot it has reached, which is small here. It counts roads only: if the shortest distance or time matters, roads need weights and a different method, such as Dijkstra’s.',
  lesson: { track: 'generic-cs', slug: 'bfs' },
  bottleneck: 'finder',
};
