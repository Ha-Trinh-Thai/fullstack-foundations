import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ben: FlowNode = { id: 'ben', label: 'Ben', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 9.5, y: 3, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'users table', x: 18.5, y: 3, w: 4.5, h: 2, kind: 'db' };

export const selfMadeAdmin: Scenario = {
  id: 'self-made-admin',
  title: 'The customer who got promoted',
  situation:
    'A customer account has the role `admin`, and nobody on the team gave it. The logs show a hand-written profile request with `"role": "admin"` next to the display name, and the route turns every key in the body into a column to update. The same table also holds `store_credit`.',
  question: 'What do you change in the profile route?',
  problem: {
    label: 'Ben adds a role to his profile request and the API writes it to the users table',
    w: 24,
    h: 8,
    nodes: [ben, api, db],
    hops: [
      { from: 'ben', to: 'api', label: 'name + role', note: 'Ben writes the request himself. The profile page has no role field.' },
      { at: 'api', note: 'The handler builds the update from whatever keys arrived.', tag: { api: 'all keys' } },
      { from: 'api', to: 'db', label: 'write both', kind: 'data', note: 'The name and the role are both saved.', set: { db: 'hot' }, tag: { db: 'role: admin' } },
      { from: 'api', to: 'ben', label: '200', kind: 'response', note: 'Ben now has staff powers.' },
    ],
  },
  options: [
    {
      id: 'strip-role',
      text: 'Delete any `role` key from the body before saving',
      correct: false,
      why: 'As a stopgap in the next few minutes, this closes the exact request you saw. It blocks one name, though, and the request can name any other column, such as `store_credit`. A column added next month is writable until someone remembers to block it.',
      flow: {
        label: 'The role is removed, but another column in the same body is still written',
        w: 24,
        h: 8,
        nodes: [ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'store_credit', note: 'Ben asks for a different column this time.' },
          { at: 'api', note: 'There is no role key to delete, so everything passes.', tag: { api: 'role removed' } },
          { from: 'api', to: 'db', label: 'write credit', kind: 'data', note: 'He has given himself money to spend.', set: { db: 'hot' }, tag: { db: 'still open' } },
        ],
      },
    },
    {
      id: 'audit-role',
      text: 'Log every change of role and review the log daily',
      correct: false,
      why: 'A log of role changes is worth having, and it would help you find this one sooner. It records the change after it has happened. An admin can do a lot of damage before the next daily review, and other columns are not watched.',
      flow: {
        label: 'The change is written and only afterwards noted in a log',
        w: 24,
        h: 8,
        nodes: [ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'name + role', note: 'The same request arrives.' },
          { from: 'api', to: 'db', label: 'write both', kind: 'data', note: 'Nothing stops the write.', set: { db: 'hot' }, tag: { db: 'role: admin' } },
          { at: 'api', note: 'A log line is added. Someone will read it tomorrow.', tag: { api: 'logged' } },
          { from: 'api', to: 'ben', label: '200', kind: 'response', note: 'Until then Ben is an admin.' },
        ],
      },
    },
    {
      id: 'named-fields',
      text: 'Save just the fields a shopper is meant to edit',
      correct: true,
      why: 'Declare the allowed fields in a strict schema, name those columns in the SQL, and refuse a body with any other key with `422`. This also stops the body’s keys being pasted into the SQL. Then check which accounts already have roles or credit they should not, because the fix does not undo them.',
      flow: {
        label: 'A strict list refuses the extra key, and a normal profile change still saves',
        w: 24,
        h: 8,
        nodes: [ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ben', to: 'api', label: 'name + role', note: 'Ben tries again.' },
          { from: 'api', to: 'ben', label: '422', kind: 'error', note: 'The schema does not know a role field, so the whole request is refused.', tag: { api: 'strict list' } },
          { from: 'ben', to: 'api', label: 'name only', note: 'An ordinary profile change arrives.' },
          { from: 'api', to: 'db', label: 'set name', kind: 'data', note: 'The column name is written in the code, not taken from the request.', set: { db: 'good' }, tag: { db: 'name only' } },
        ],
      },
    },
  ],
  explainSimply:
    'A club asks members to update their details on a blank sheet, and the clerk copies every line into the records, including “I am the manager”. Give members a printed form with a box for each thing they may change, and hand back any sheet with extra lines.',
  costs:
    'Each new profile field must be added to the list before it can be saved. Changing a role needs its own admin route with its own permission check.',
  lesson: { track: 'backend', slug: 'web-vulnerabilities' },
  bottleneck: 'db',
};
