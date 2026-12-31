import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const falseSaved: Scenario = {
  id: 'false-saved',
  title: 'The price that did not stick',
  situation:
    'A clerk changes an order’s delivery price from €9 to €5, sees €5 and tells the customer, but after a reload it says €9. The page writes the new price into the cell as soon as she presses Enter and never reads the reply. The API had answered 403: her role may not lower it.',
  question: 'How should the page handle the edit?',
  problem: {
    label: 'The cell shows the new price although the server refused the change',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'staff', to: 'table', label: '€9 to €5', note: 'The cell shows €5 at once.', tag: { table: 'shows €5' } },
      { from: 'table', to: 'api', label: 'save €5', note: 'The page sends the change and moves on.' },
      { from: 'api', to: 'table', label: '403', kind: 'error', note: 'The server refuses, and nobody reads the answer.', set: { table: 'hot' } },
      { at: 'db', note: 'The stored price is still €9.', tag: { db: '€9' } },
      { from: 'staff', to: 'table', label: 'reload', note: 'Only now does she see €9, after telling the customer €5.' },
    ],
  },
  options: [
    {
      id: 'retry',
      text: 'Send the change again, and keep trying until it is accepted',
      correct: false,
      why: 'Retrying helps when a request is lost or the server is briefly down. A 403 is a decision, not a fault: the same person asking the same thing gets the same answer every time.',
      flow: {
        label: 'Every retry is refused and the cell goes on showing the wrong price',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'table', to: 'api', label: 'save €5', note: 'The page tries again.' },
          { from: 'api', to: 'table', label: '403', kind: 'error', note: 'Her role has not changed.' },
          { from: 'table', to: 'api', label: 'save €5', note: 'And again, without end.', tag: { table: 'shows €5' } },
          { from: 'api', to: 'table', label: '403', kind: 'error', note: 'The screen still claims a price that does not exist.' },
        ],
      },
    },
    {
      id: 'reload-rows',
      text: 'Reload the rows from the server every minute to stay current',
      correct: false,
      why: 'Regular reloading is useful for seeing what colleagues changed. She can still read €5 to a customer during that minute, and then the cell turns back to €9 with no explanation.',
      flow: {
        label: 'The wrong price stays for up to a minute and then changes silently',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { at: 'table', note: 'For up to a minute the cell shows €5.', tag: { table: 'shows €5' } },
          { from: 'table', to: 'staff', label: '€5', kind: 'error', note: 'She passes it on to the customer.' },
          { from: 'table', to: 'api', label: 'reload', note: 'The timer fires.' },
          { from: 'api', to: 'table', label: '€9', kind: 'response', note: 'The price changes back and says nothing about why.' },
        ],
      },
    },
    {
      id: 'wait-for-yes',
      text: 'Show €5 as unsaved until the answer; on a no, explain why',
      correct: true,
      why: 'The page reads the reply. Until then the cell is marked “saving”; on success it becomes the server’s value, and on refusal it returns to €9 with a message such as “Your role cannot lower delivery prices”. A price the server must check should not look final before it has.',
      flow: {
        label: 'The new price stays marked as unsaved and the refusal is shown',
        w: 24,
        h: 8,
        nodes: [staff, table, api, db],
        hops: [
          { from: 'staff', to: 'table', label: '€9 to €5', note: 'The cell marks €5 as not yet saved.', tag: { table: '€5 saving' } },
          { from: 'table', to: 'api', label: 'save €5', note: 'The change is sent.' },
          { from: 'api', to: 'table', label: '403', kind: 'error', note: 'The server refuses it.' },
          { from: 'table', to: 'staff', label: '€9, and why', kind: 'response', note: 'She learns it before she speaks to the customer.', set: { table: 'good' }, tag: { table: '€9 kept' } },
        ],
      },
    },
  ],
  explainSimply:
    'Do not tell a friend the table is booked while you are still on the phone asking. Say “checking”, and if the restaurant says no, say no and why.',
  costs:
    'Staff now wait a moment before an edit counts, and every failure needs its own clear message. If the reply is lost, the page cannot know the result, so it must say so and reload that row.',
  lesson: { track: 'frontend', slug: 'dp-optimistic-offline' },
  bottleneck: 'table',
};
