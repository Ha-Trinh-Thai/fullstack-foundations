import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'tests', x: 0.5, y: 1, kind: 'worker' };
const code: FlowNode = { id: 'code', label: 'orders API', x: 9.5, y: 1, w: 5, kind: 'server' };
const fake: FlowNode = { id: 'fake', label: 'database fake', sub: 'returns set rows', x: 18, y: 1, w: 5.5, kind: 'plain' };
const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 7.5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'live shop', sub: 'Postgres', x: 18, y: 7.5, w: 5.5, kind: 'server' };

export const friendlyFake: Scenario = {
  id: 'friendly-fake',
  title: 'The query nobody ran',
  situation:
    'The “My orders” page now answers `500`, because a release asks Postgres for a column called `creatd_at` instead of `created_at`. The tests for that endpoint passed: they swap the database for a fake, a small object that hands back prepared rows whatever SQL it is given.',
  question: 'You will correct the spelling. What stops the next broken query from getting a green build?',
  problem: {
    label: 'A stand-in database accepts a misspelled query, so the build is green and the live page fails',
    w: 24,
    h: 10.5,
    nodes: [tests, code, fake, build, shop],
    hops: [
      { from: 'tests', to: 'code', label: 'GET /orders', note: 'The test calls the endpoint.' },
      { from: 'code', to: 'fake', label: 'SELECT creatd_at', kind: 'data', note: 'The SQL has a typo, but nothing here reads SQL.' },
      { from: 'fake', to: 'code', label: 'two orders', kind: 'response', note: 'The prepared rows come back as if all were well.', tag: { fake: 'accepts any SQL' } },
      { from: 'tests', to: 'build', label: 'all pass', kind: 'response', note: 'The answer looks right, so the build is green.' },
      { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The live shop sends the query to Postgres for the first time.' },
      { at: 'shop', note: 'Postgres says the column does not exist, and the page answers 500.', set: { shop: 'down' }, tag: { shop: '500' } },
    ],
  },
  options: [
    {
      id: 'richer-fake',
      text: 'Give the fake database more rows to return',
      correct: false,
      why: 'Richer rows help to test what your code does with many orders, or with none. The fake still never reads the SQL, so a misspelled column gets the same friendly answer.',
      flow: {
        label: 'A fake with more rows still accepts broken SQL',
        w: 24,
        h: 10.5,
        nodes: [tests, code, fake, build, { ...shop, tone: 'hot' }],
        hops: [
          { at: 'fake', note: 'The team fills it with fifty orders of every kind.', tag: { fake: '50 rows' } },
          { from: 'code', to: 'fake', label: 'a new typo', kind: 'data', note: 'A later edit misspells another column.' },
          { from: 'fake', to: 'code', label: '50 orders', kind: 'response', note: 'The fake answers as usual.' },
          { from: 'tests', to: 'build', label: 'all pass', kind: 'response', note: 'More data, the same blind spot.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The page breaks for shoppers again.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'real-postgres',
      text: 'Run these tests against a real Postgres',
      correct: true,
      why: 'Start a throwaway Postgres in the build, create the tables with the same migrations as the shop, and add a few rows. The endpoint then runs its real SQL, and a misspelled column makes the test fail before the release. It only checks queries that some test actually runs.',
      flow: {
        label: 'The tests run the real SQL on a test database, which rejects the typo before release',
        w: 24,
        h: 10.5,
        nodes: [tests, code, fake, build, { ...shop, tone: 'hot' }, { id: 'db', label: 'test Postgres', sub: 'same tables', x: 9.5, y: 5.6, w: 5, kind: 'db' }],
        hops: [
          { from: 'tests', to: 'code', label: 'GET /orders', note: 'The same test, now without the stand-in.' },
          { from: 'code', to: 'db', label: 'SELECT creatd_at', kind: 'data', note: 'The query goes to a database that reads it.' },
          { from: 'db', to: 'code', label: 'no such column', kind: 'error', note: 'Postgres refuses, and the test goes red.', set: { db: 'hot' } },
          { at: 'code', note: 'You write `created_at`, and the test passes.', set: { db: 'good' }, tag: { code: 'fixed' } },
          { from: 'tests', to: 'build', label: 'all pass', kind: 'response', note: 'This green result includes the real query.', set: { build: 'good' } },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: '“My orders” loads for shoppers.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'check-call',
      text: 'Check the fake was queried with the user id',
      correct: false,
      why: 'Checking the call can catch code that forgets to filter by user, which matters. It says nothing about whether Postgres accepts the SQL around that id.',
      flow: {
        label: 'Checking how the fake was called passes while the query is still broken',
        w: 24,
        h: 10.5,
        nodes: [tests, code, fake, build, { ...shop, tone: 'hot' }],
        hops: [
          { from: 'tests', to: 'code', label: 'orders for Ana', note: 'The test asks for one user’s orders.' },
          { from: 'code', to: 'fake', label: 'creatd_at, Ana', kind: 'data', note: 'The right id travels with the wrong column name.' },
          { from: 'fake', to: 'code', label: 'two orders', kind: 'response', note: 'The new assertion only looks at which id the fake was given.' },
          { from: 'tests', to: 'build', label: 'all pass', kind: 'response', note: 'The typo is still there.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The real database rejects it, as before.', set: { shop: 'down' } },
        ],
      },
    },
  ],
  explainSimply:
    'You practise ordering in a foreign language with a friend who nods at anything you say. Only a real waiter will tell you that you got a word wrong. So practise with someone who actually understands the language.',
  costs:
    'The build now needs a Postgres, must apply the migrations and must clean the data between tests. These tests are slower than ones with a fake, and a query on a path no test takes stays unchecked.',
  lesson: { track: 'testing', slug: 'api-testing' },
  bottleneck: 'shop',
};
