import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', sub: 'six charts', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };

export const chartsInLine: Scenario = {
  id: 'charts-in-line',
  title: 'The charts trickle in',
  situation:
    'The dashboard has six charts that appear one after another, and the last one shows after 3 seconds. Each answer takes 0.5 seconds, each chart is asked for only when the one before it has been drawn, and no chart needs another’s data. The API and Postgres are almost idle.',
  question: 'How do you get the last chart on screen sooner?',
  problem: {
    label: 'The dashboard asks for one chart, waits for it, then asks for the next, six times',
    w: 24,
    h: 8,
    nodes: [owner, dash, api, db],
    hops: [
      { from: 'owner', to: 'dash', label: 'open page', note: 'The owner opens the dashboard.' },
      { from: 'dash', to: 'api', label: 'chart 1?', note: 'Only the first chart is requested.' },
      { from: 'api', to: 'db', label: 'query 1', kind: 'data', note: 'Postgres has little else to do.' },
      { from: 'api', to: 'dash', label: 'chart 1', kind: 'response', note: 'The first answer takes 0.5 seconds.', tag: { dash: '0.5 s' } },
      { from: 'dash', to: 'api', label: 'chart 2?', note: 'Only now does the second request start. It uses nothing from chart 1.', tag: { dash: '5 to go' } },
      { at: 'dash', note: 'The other charts follow in the same way. Six waits of 0.5 seconds make 3 seconds.', set: { dash: 'hot' }, tag: { dash: 'done: 3 s' } },
    ],
  },
  options: [
    {
      id: 'placeholders',
      text: 'Show a grey placeholder in each chart’s place while it loads',
      correct: false,
      why: 'Placeholders show that something is coming and stop the page from jumping around, so they are worth having. They change nothing about when requests start: the last chart still arrives after 3 seconds.',
      flow: {
        label: 'Grey boxes appear at once but the charts still load one after another',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { at: 'dash', note: 'Six grey boxes appear straight away.', tag: { dash: '6 grey boxes' } },
          { from: 'dash', to: 'api', label: 'chart 1?', note: 'Behind the boxes, the requests still go out singly.' },
          { from: 'api', to: 'dash', label: 'chart 1', kind: 'response', note: 'One box turns into a chart after 0.5 seconds.' },
          { at: 'dash', note: 'The last box turns into a chart after the same 3 seconds.', tag: { dash: 'still 3 s' } },
        ],
      },
    },
    {
      id: 'more-servers',
      text: 'Run three more API servers, so the charts have more room to work',
      correct: false,
      why: 'More servers help when requests queue for a busy API. This API is almost idle, and the page only ever has one request in the air, so the extra servers have nothing to do at the same time.',
      flow: {
        label: 'With more API servers the single request in flight still takes half a second',
        w: 24,
        h: 11,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db, { ...api, id: 'extra', label: '3 new APIs', y: 8.2 }],
        hops: [
          { from: 'dash', to: 'api', label: 'chart 1?', note: 'One request goes to one server.' },
          { from: 'api', to: 'dash', label: 'chart 1', kind: 'response', note: 'It takes the same 0.5 seconds.' },
          { from: 'dash', to: 'extra', label: 'chart 2?', note: 'The next request may land on a new server, but it still has to wait its turn.' },
          { at: 'dash', note: 'Six turns of 0.5 seconds are still 3 seconds.', tag: { dash: 'still 3 s' } },
        ],
      },
    },
    {
      id: 'all-together',
      text: 'Ask for all six charts at the same moment when the page opens',
      correct: true,
      why: 'No chart needs another’s result, so none has a reason to wait. The six waits now overlap, and if each query still takes about 0.5 seconds when they run side by side, all charts are there after about 0.5 seconds. Let each chart draw as soon as its own answer arrives.',
      flow: {
        label: 'Six requests leave together and all six charts arrive after about half a second',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'owner', to: 'dash', label: 'open page', note: 'The owner opens the dashboard again.' },
          { from: 'dash', to: 'api', label: 'all six requests', note: 'Every request starts before any answer is back.' },
          { from: 'api', to: 'db', label: 'six queries', kind: 'data', note: 'An idle database can work on them side by side.' },
          { from: 'db', to: 'api', label: 'six results', kind: 'response', note: 'The waits happen at the same time, not one after another.' },
          { from: 'api', to: 'dash', label: 'six answers', kind: 'response', note: 'The last chart shows after about half a second.', set: { dash: 'good' }, tag: { dash: 'about 0.5 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'If you need six dishes from a kitchen with plenty of cooks, you order them all at once. Ordering the next one only after the last has arrived keeps the cooks waiting, and you too.',
  costs:
    'Each viewer now sends six queries at once, so many viewers opening the page together hit the database harder, and they share a limited pool of connections. Each chart also needs its own loading and error state, so that one failure does not blank the rest. Over HTTP/1.1 a browser usually opens only six connections to one address, so a seventh chart would wait its turn; HTTP/2 avoids that.',
  lesson: { track: 'frameworks', slug: 'data-fetching' },
  bottleneck: 'dash',
};
