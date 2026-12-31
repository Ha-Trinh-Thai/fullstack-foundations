import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const partner: FlowNode = { id: 'partner', label: 'partner shop', sub: 'sells for you', x: 0.3, y: 3.5, w: 4, kind: 'external' };
const api: FlowNode = { id: 'api', label: 'API server', x: 9.5, y: 3.5, kind: 'server' };
const dash: FlowNode = { id: 'dash', label: 'monitoring', sub: 'counts sales', x: 19, y: 3.5, w: 4.5, kind: 'worker' };

export const fineButFailed: Scenario = {
  id: 'fine-but-failed',
  title: 'Sales that never happened',
  situation:
    'Yesterday 40 orders from a partner were turned down as out of stock, yet the partner’s report and your dashboard count all 40 as sales. Each reply was `200 OK` with `{"error": "out of stock"}` in the body. Both programs look only at the first line of the reply.',
  question: 'What do you change so that other programs can tell what happened?',
  problem: {
    label: 'A refused order is answered with 200, so the partner and the dashboard count a sale',
    w: 24,
    h: 10,
    nodes: [partner, api, dash],
    hops: [
      { from: 'partner', to: 'api', label: 'POST /orders', note: 'The partner sends an order for a Cap.' },
      { at: 'api', note: 'No Cap is left, so no order is made.', tag: { api: 'no stock' } },
      { from: 'api', to: 'partner', label: '200 + error', kind: 'response', note: 'The bad news is only in the body.', tag: { partner: 'counts sale' } },
      { from: 'api', to: 'dash', label: '200', kind: 'data', note: 'The dashboard sees a success too.', set: { dash: 'hot' }, tag: { dash: '40 false' } },
    ],
  },
  options: [
    {
      id: 'status-code',
      text: 'Send a 4xx or 5xx status that matches what went wrong',
      correct: true,
      why: 'Programs read the status first. Out of stock is a `409`, bad input a `422` and a crash on your side a `500`, so each is counted as a failure. Keep the explanation in the body. Past reports stay wrong until you correct them.',
      flow: {
        label: 'A refused order is answered with 409, so both programs count a failure',
        w: 24,
        h: 10,
        nodes: [partner, api, { ...dash, tone: 'hot' }],
        hops: [
          { from: 'partner', to: 'api', label: 'POST /orders', note: 'The partner orders a Cap that is sold out.' },
          { from: 'api', to: 'partner', label: '409 conflict', kind: 'error', note: 'The status says the order clashes with the stock.', tag: { partner: 'not sold' } },
          { from: 'api', to: 'dash', label: '409', kind: 'data', note: 'The dashboard counts it with the failures.', set: { dash: 'good' }, tag: { dash: 'true count' } },
        ],
      },
    },
    {
      id: 'clearer-text',
      text: 'Rewrite every error message so it plainly says why',
      correct: false,
      why: 'Clear messages help the developer who reads a failed reply. These two programs never read the body, so for them nothing changes.',
      flow: {
        label: 'The message is clearer but the status is still 200, so the sale is still counted',
        w: 24,
        h: 10,
        nodes: [partner, api, { ...dash, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'The body now says "Sorry, the Cap is sold out".', tag: { api: 'new text' } },
          { from: 'partner', to: 'api', label: 'POST /orders', note: 'The partner sends an order.' },
          { from: 'api', to: 'partner', label: '200 + message', kind: 'response', note: 'The first line still says OK.', tag: { partner: 'counts sale' } },
          { from: 'api', to: 'dash', label: '200', kind: 'data', note: 'The dashboard does not see the words.', tag: { dash: 'still wrong' } },
        ],
      },
    },
    {
      id: 'send-again',
      text: 'Ask the partner to send each order again an hour later',
      correct: false,
      why: 'Sending again helps when an order was lost on the way or the server was briefly down. The partner does not know which orders failed, because the replies said OK. A sold-out Cap is still sold out, and the second reply says OK as well.',
      flow: {
        label: 'The order is sent again, refused again and counted as a sale again',
        w: 24,
        h: 10,
        nodes: [partner, api, { ...dash, tone: 'hot' }],
        hops: [
          { at: 'partner', note: 'The partner now sends every order twice, an hour apart.', tag: { partner: 'resends' } },
          { from: 'partner', to: 'api', label: 'POST again', note: 'The same order for a Cap.' },
          { from: 'api', to: 'partner', label: '200 + error', kind: 'response', note: 'It is refused again, and still looks fine.' },
          { from: 'api', to: 'dash', label: '200', kind: 'data', note: 'Now the dashboard counts it once more.', tag: { dash: 'even worse' } },
        ],
      },
    },
  ],
  explainSimply:
    'A parcel comes back stamped "delivered" with a note inside saying it was not. The clerk who only reads stamps files it as done. Change the stamp.',
  costs:
    'A changed status code can break a client that expects `200`, so tell partners first or make the change in a new API version. You also have to choose a code for every way a request can fail.',
  lesson: { track: 'backend', slug: 'methods-status-codes' },
  bottleneck: 'dash',
};
