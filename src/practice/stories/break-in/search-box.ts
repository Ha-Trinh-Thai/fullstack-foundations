import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const visitor: FlowNode = { id: 'user', label: 'visitor', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 9.5, y: 3, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19, y: 3, kind: 'db' };

export const searchBox: Scenario = {
  id: 'search-box',
  title: 'The search box that rewrites the query',
  situation:
    'A visitor has seen products that are not published yet, and an honest search for “men’s boots” ends in a database error. The search handler builds its SQL by joining strings, with the search words (inside quotes) and the maximum price (a bare number) placed straight into the text.',
  question: 'How do you fix the search?',
  problem: {
    label: 'Text from the search form is joined into the SQL, and the database reads part of it as the command',
    w: 24,
    h: 8,
    nodes: [visitor, api, db],
    hops: [
      { from: 'user', to: 'api', label: 'odd search text', note: 'Someone types text into the search form that is not a normal search.' },
      { at: 'api', note: 'The API joins that text into the SQL, so data and command travel as one string.', tag: { api: 'one string' } },
      { from: 'api', to: 'db', label: 'changed SQL', kind: 'data', note: 'The database reads some of the text as part of the command.', set: { db: 'hot' }, tag: { db: 'new meaning' } },
      { from: 'db', to: 'api', label: 'hidden rows', kind: 'error', note: 'The condition that hid unpublished products no longer holds.' },
      { from: 'api', to: 'user', label: 'hidden rows', kind: 'error', note: 'The visitor sees what was never meant to be shown.' },
    ],
  },
  options: [
    {
      id: 'strip-quotes',
      text: 'Remove quote characters from the input before building the query',
      correct: false,
      why: 'Checking the shape of input is worthwhile, for example that a price really is a number. Removing quotes is not that: the price sits in the SQL with no quotes around it, so its text can still change the command. It also spoils honest searches such as “men’s boots”.',
      flow: {
        label: 'Quotes are removed, but the price is still joined into the SQL without quotes',
        w: 24,
        h: 8,
        nodes: [visitor, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'user', to: 'api', label: 'men’s boots', note: 'An honest shopper searches for boots.' },
          { at: 'api', note: 'The quote is cut out, so the search is now for “mens boots” and may find nothing.', tag: { api: 'mens boots' } },
          { from: 'user', to: 'api', label: 'odd price text', note: 'Someone sends text where a price should be. It needs no quote.' },
          { from: 'api', to: 'db', label: 'changed SQL', kind: 'data', note: 'The database still reads part of it as the command.', set: { db: 'hot' }, tag: { db: 'still open' } },
        ],
      },
    },
    {
      id: 'hide-errors',
      text: 'Hide database errors and show a plain “Something went wrong” page',
      correct: false,
      why: 'You should do this anyway, because detailed errors tell strangers how your database is laid out. But it only changes what people see when a query fails. A query that was changed and still runs returns its rows as before.',
      flow: {
        label: 'Errors are hidden, but a changed query that runs still returns hidden rows',
        w: 24,
        h: 8,
        nodes: [visitor, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'user', to: 'api', label: 'odd search text', note: 'The same strange text arrives.' },
          { from: 'api', to: 'db', label: 'changed SQL', kind: 'data', note: 'The query is still built by joining strings.', set: { db: 'hot' }, tag: { db: 'still open' } },
          { from: 'db', to: 'api', label: 'hidden rows', kind: 'error', note: 'The query is valid, so there is no error to hide.' },
          { from: 'api', to: 'user', label: 'hidden rows', kind: 'error', note: 'The leak continues, and it is now quieter.' },
        ],
      },
    },
    {
      id: 'parameters',
      text: 'Send the SQL with placeholders and pass the values separately',
      correct: true,
      why: 'With a parameterised query, `$1` and `$2` mark where values go, and Postgres receives them apart from the SQL text. A value is never read as part of the command, so quotes are just characters. Fix every query that joins input, not only this one.',
      flow: {
        label: 'The SQL with placeholders and the values travel separately, so the input stays data',
        w: 24,
        h: 8,
        nodes: [visitor, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'user', to: 'api', label: 'odd search text', note: 'The same strange text arrives.' },
          { from: 'api', to: 'db', label: 'SQL with $1, $2', note: 'The command is fixed in the code and never contains user input.' },
          { from: 'api', to: 'db', label: 'values', kind: 'data', note: 'The words and the price travel separately, and only ever as values.', tag: { db: 'data only' }, set: { db: 'good' } },
          { from: 'db', to: 'api', label: 'no match', kind: 'response', note: 'No published product has that odd name, so nothing comes back.' },
          { from: 'api', to: 'user', label: 'no results', kind: 'response', note: 'An honest search for “men’s boots” now works too.' },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine a clerk who obeys whatever is written on a form, so a note in the “name” line can become an order. The fix is a form where the instructions are printed in advance, and anything you write in a box is only ever treated as the contents of that box.',
  costs:
    'Placeholders can stand only for values, not for column names or sort direction, so choices like sorting need a fixed list in your code. Someone also has to find every other query that still joins strings.',
  lesson: { track: 'backend', slug: 'web-vulnerabilities' },
  bottleneck: 'db',
};
