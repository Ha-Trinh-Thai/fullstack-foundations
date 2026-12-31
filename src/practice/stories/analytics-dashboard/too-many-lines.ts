import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shop: FlowNode = { id: 'shop', label: 'customers', x: 0.3, y: 3.5, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const metrics: FlowNode = { id: 'metrics', label: 'metrics server', sub: '8 GB', x: 18.5, y: 3.5, w: 5, h: 2, kind: 'db' };
const logs: FlowNode = { id: 'logs', label: 'logs', x: 9, y: 8.2, w: 3.5, h: 2, kind: 'db' };

export const tooManyLines: Scenario = {
  id: 'too-many-lines',
  title: 'The memory that keeps filling',
  situation:
    'To see which customers hit errors, someone added the customer id as a label on the API’s request counts. The metrics server now fills its 8 GB and dies once 40,000 of the 200,000 customers have shopped, holding about 1 million series (separately stored lines of numbers). The API’s logs already record the customer id of every request.',
  question: 'The server must stay up as more customers shop. What do you change?',
  problem: {
    label: 'Every customer id creates new series on the metrics server until its memory is full',
    w: 24,
    h: 11,
    nodes: [shop, api, metrics, logs],
    hops: [
      { from: 'shop', to: 'api', label: 'requests', note: 'Customers browse and buy.' },
      { from: 'api', to: 'logs', label: 'one line each', kind: 'data', note: 'Each request is written to the logs, with its customer id.' },
      { from: 'api', to: 'metrics', label: 'count by id', kind: 'data', note: 'Six routes and four status classes made 24 series. Now each customer can add 24 more.', tag: { metrics: '1M series' } },
      { at: 'metrics', note: 'Every series is kept in memory, and 8 GB is used up.', set: { metrics: 'down' }, tag: { metrics: 'out of memory' } },
    ],
  },
  options: [
    {
      id: 'drop-label',
      text: 'Remove that label, and look up single customers in the logs',
      correct: true,
      why: 'Every new label value makes a new series, and ids have no end. Without the label, the counts are back to 24 series however many people shop. A question about one customer is still answered by searching the logs for that id.',
      flow: {
        label: 'Without the customer id label the metrics server holds 24 series, and the logs answer questions about one customer',
        w: 24,
        h: 11,
        nodes: [shop, api, { ...metrics, tone: 'down' }, logs],
        hops: [
          { from: 'api', to: 'metrics', label: 'route, status', kind: 'data', note: 'The API now counts by route and status class only.', set: { metrics: 'good' }, tag: { metrics: '24 series' } },
          { from: 'shop', to: 'api', label: 'requests', note: 'More customers arrive, and the series count stays the same.' },
          { from: 'api', to: 'logs', label: 'one line each', kind: 'data', note: 'The customer id stays in the logs, where one more value costs one line.' },
          { at: 'logs', note: 'Search for an id to see that customer’s errors.', tag: { logs: 'search by id' } },
        ],
      },
    },
    {
      id: 'collect-less',
      text: 'Read the numbers from the API once a minute, not every 10 s',
      correct: false,
      why: 'Reading less often saves disk, since each series gets fewer points. The memory here goes on the number of series, and every customer still creates their own. It fills up much as before.',
      flow: {
        label: 'Reading the numbers less often leaves the same number of series',
        w: 24,
        h: 11,
        nodes: [shop, api, { ...metrics, tone: 'down' }, logs],
        hops: [
          { at: 'metrics', note: 'You restart the server and set a longer interval.', set: { metrics: 'normal' }, tag: { metrics: 'every 60 s' } },
          { from: 'api', to: 'metrics', label: 'count by id', kind: 'data', note: 'Each visit carries the same series as before, only less often.', tag: { metrics: '1M series' } },
          { at: 'metrics', note: 'One point or six per minute, a million series still need their place in memory.', set: { metrics: 'down' }, tag: { metrics: 'out of memory' } },
        ],
      },
    },
    {
      id: 'more-memory',
      text: 'Move the metrics server to a machine with 32 GB of memory',
      correct: false,
      why: 'A bigger machine is a fair way to buy time when series grow slowly and will level off. All 200,000 customers would make about 5 million series, five times what filled 8 GB. That needs roughly 40 GB, before the shop grows at all.',
      flow: {
        label: 'A 32 GB server lasts longer but still fills as more customers shop',
        w: 24,
        h: 11,
        nodes: [shop, api, { ...metrics, tone: 'down' }, logs],
        hops: [
          { at: 'metrics', note: 'The server comes back with four times the memory.', set: { metrics: 'normal' }, tag: { metrics: '32 GB' } },
          { from: 'shop', to: 'api', label: 'requests', note: 'More and more customers shop.' },
          { from: 'api', to: 'metrics', label: 'count by id', kind: 'data', note: 'By about 160,000 customers the new memory is full too.', tag: { metrics: '4M series' } },
          { at: 'metrics', note: 'The same crash arrives, only later.', set: { metrics: 'down' }, tag: { metrics: 'out of memory' } },
        ],
      },
    },
  ],
  explainSimply:
    'A tally sheet with a column for “paid” and one for “refused” stays on one page. Give every customer a column of their own and the sheet never stops growing. For one person’s story, look in the receipt book instead.',
  costs:
    'You can no longer draw a graph or set an alert for one customer, and searching logs is slower than reading a counter. Series already recorded can stay in memory for a while, even after a restart, so the server may need help to get back up.',
  lesson: { track: 'devops', slug: 'ops-metrics-alerting' },
  bottleneck: 'metrics',
};
