import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const deadButtons: Scenario = {
  id: 'dead-buttons',
  title: '“Ship” does nothing further down',
  situation:
    'Each row has a “Ship” button, which works on the first 50 rows and does nothing on rows that arrive as staff scroll. A setup function runs once, when the page opens, and calls `addEventListener` on every button with a new function each time.',
  question: 'How do you make “Ship” work on every row, once per click?',
  problem: {
    label: 'Buttons added after the setup ran have nothing listening to them',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { at: 'table', note: 'The page opens and the setup wires up the 50 buttons that exist.', tag: { table: '50 wired' } },
      { from: 'table', to: 'api', label: 'next 50', note: 'The clerk scrolls down.' },
      { from: 'api', to: 'table', label: '50 rows', kind: 'response', note: 'New rows and new buttons are added. The setup does not run again.' },
      { from: 'staff', to: 'table', label: 'Ship row 60', note: 'The clerk clicks a new button.' },
      { at: 'table', note: 'Nothing is listening on that button, so no request is sent.', set: { table: 'hot' }, tag: { table: 'no response' } },
    ],
  },
  options: [
    {
      id: 'table-listener',
      text: 'Put one click listener on the table, not on each button',
      correct: true,
      why: 'A click on any button bubbles up to the table, so one listener there serves rows added later too. It reads `event.target.closest(\'button.ship\')` and ignores clicks that return nothing. The table element must stay in the page while its rows change.',
      flow: {
        label: 'One listener on the table hears clicks from old and new rows',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { at: 'table', note: 'The page opens and adds a single listener to the table.', tag: { table: '1 listener' } },
          { from: 'api', to: 'table', label: '50 more rows', kind: 'response', note: 'Rows arrive later and need no setup.' },
          { from: 'staff', to: 'table', label: 'Ship row 60', note: 'The click bubbles from the button up to the table.' },
          { from: 'table', to: 'api', label: 'ship order', note: 'The handler reads the order id from the clicked row.', set: { table: 'good' } },
          { from: 'api', to: 'db', label: 'mark shipped', kind: 'data', note: 'One click makes one request.' },
        ],
      },
    },
    {
      id: 'setup-on-load',
      text: 'Run the same setup again each time more rows have been added',
      correct: false,
      why: 'This does wire up the new rows, and it would be fine if it touched only them. The setup covers every button with a new function, so old buttons gain a second listener and ship their order twice, then three times.',
      flow: {
        label: 'Running the setup again gives the old buttons a second listener',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '50 more rows', kind: 'response', note: 'The new rows arrive.' },
          { at: 'table', note: 'The setup runs over all 100 buttons. The first 50 now have two listeners.', tag: { table: 'doubled' } },
          { from: 'staff', to: 'table', label: 'Ship row 3', note: 'The clerk clicks an old button.' },
          { from: 'table', to: 'api', label: 'ship, twice', kind: 'error', note: 'Both listeners run, so two requests are sent.' },
          { from: 'api', to: 'db', label: 'ship twice', kind: 'error', note: 'Without a check in the API, the order is shipped twice.' },
        ],
      },
    },
    {
      id: 'setup-timer',
      text: 'Find new buttons every 2 seconds and wire up the whole table again',
      correct: false,
      why: 'A timer catches rows however they arrive, without touching the loading code. But a new row stays dead until the next tick, and every tick adds yet another listener to all the older buttons.',
      flow: {
        label: 'Every tick of the timer adds one more listener to each button',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'table', label: '50 more rows', kind: 'response', note: 'The new buttons are dead until the timer fires.' },
          { at: 'table', note: 'After one minute the setup has run 30 more times over every button.', tag: { table: 'piling up' } },
          { from: 'staff', to: 'table', label: 'Ship row 3', note: 'The clerk clicks one old button, once.' },
          { from: 'table', to: 'api', label: '31 requests', kind: 'error', note: 'Each of its 31 listeners sends its own request.' },
        ],
      },
    },
  ],
  explainSimply:
    'Instead of giving each new flat its own doorman, you put one at the entrance of the building. He asks each visitor which flat they want, however many flats are added.',
  costs:
    'The handler now has to work out which row was clicked, and a `stopPropagation()` inside a row would hide the click from it. A double click still sends two requests, so disable the button while it works and let the API refuse to ship twice.',
  lesson: { track: 'frontend', slug: 'events' },
  bottleneck: 'table',
};
