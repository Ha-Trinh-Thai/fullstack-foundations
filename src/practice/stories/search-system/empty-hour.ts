import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'products', x: 19.2, y: 7, w: 4.5, h: 2, kind: 'db' };
const next: FlowNode = { id: 'next', label: 'second index', x: 5.8, y: 7, w: 4.5, h: 2, kind: 'external' };

export const emptyHour: Scenario = {
  id: 'empty-hour',
  title: 'Sunday afternoons without results',
  situation:
    'Every Sunday at 14:00 a job deletes the search index and fills it again from Postgres, to repair anything that has drifted. It takes an hour, and during that hour searches find little or nothing. Shoppers search at every hour of the day and night, and the engine has plenty of spare disk.',
  question: 'How do you keep search working while the index is rebuilt?',
  problem: {
    label: 'The index is deleted before it is rebuilt, so searches find nothing for an hour',
    w: 24,
    h: 10,
    nodes: [api, engine, db],
    hops: [
      { from: 'api', to: 'engine', label: 'delete index', note: 'The weekly job starts by removing everything.', tag: { engine: 'empty' } },
      { from: 'db', to: 'engine', label: 'all products', kind: 'data', note: 'A million products are copied over, which takes an hour.', tag: { engine: 'filling' } },
      { from: 'api', to: 'engine', label: 'search mug', note: 'A shopper searches in the middle of the job.', set: { engine: 'down' } },
      { from: 'engine', to: 'api', label: '0 results', kind: 'error', note: 'The mugs have not been copied yet, so there is nothing to find.' },
    ],
  },
  options: [
    {
      id: 'night-time',
      text: 'Move the whole job to 4 in the morning on Sundays',
      correct: false,
      why: 'Running heavy work at a quiet time is wise when it only slows things down. This job removes search altogether, and people shop at night too. They now get the empty hour.',
      flow: {
        label: 'At four in the morning the index is still deleted, and night shoppers find nothing',
        w: 24,
        h: 10,
        nodes: [api, { ...engine, tone: 'down' }, db],
        hops: [
          { from: 'api', to: 'engine', label: 'delete at 04:00', note: 'The same job runs at a quieter time.', tag: { engine: 'empty' } },
          { from: 'db', to: 'engine', label: 'all products', kind: 'data', note: 'It still takes an hour.', tag: { engine: 'filling' } },
          { from: 'api', to: 'engine', label: 'search mug', note: 'A night shopper searches.' },
          { from: 'engine', to: 'api', label: '0 results', kind: 'error', note: 'Fewer people see it, but search is still gone for an hour.' },
        ],
      },
    },
    {
      id: 'second-index',
      text: 'Fill a second index while the old one serves, then switch',
      correct: true,
      why: 'Shoppers keep using the old index until the new one is complete and checked, for example by counting products and running known searches. The switch is then one setting, and going back is the same. Product changes made during the hour must reach both, or the new index starts out stale. The copied rows need version numbers too, so that an old copy cannot overwrite a newer change.',
      flow: {
        label: 'A second index is filled and checked while the old one answers, then searches move to it',
        w: 24,
        h: 10,
        nodes: [api, engine, db, next],
        hops: [
          { from: 'db', to: 'next', label: 'all products', kind: 'data', note: 'The job fills a new index. The old one is not touched.', tag: { next: 'filling' } },
          { from: 'api', to: 'engine', label: 'search mug', note: 'During the hour, searches still use the old index.', set: { engine: 'good' }, tag: { engine: 'old index' } },
          { from: 'api', to: 'next', label: 'new changes', kind: 'event', note: 'Price and stock changes are sent to both, with their version numbers.' },
          { at: 'next', note: 'Product counts and test searches look right.', set: { next: 'good' }, tag: { next: 'checked' } },
          { from: 'api', to: 'next', label: 'searches', note: 'One setting now points the API at the new index. The old one is kept for a while.', tag: { engine: 'standby' } },
        ],
      },
    },
    {
      id: 'notice',
      text: 'Show a notice that search is being updated for an hour',
      correct: false,
      why: 'An honest message is far better than an empty page that suggests the shop sells nothing, and it is worth having for real outages. But shoppers still cannot search for an hour every week.',
      flow: {
        label: 'A notice explains the empty hour, but shoppers still cannot search',
        w: 24,
        h: 10,
        nodes: [api, { ...engine, tone: 'down' }, db],
        hops: [
          { from: 'api', to: 'engine', label: 'delete index', note: 'The job works as before.', tag: { engine: 'empty' } },
          { from: 'db', to: 'engine', label: 'all products', kind: 'data', note: 'The copy takes an hour.', tag: { engine: 'filling' } },
          { at: 'api', note: 'A search during the job gets a message instead of results.', tag: { api: 'shows notice' } },
          { at: 'api', note: 'The shopper reads why, and still cannot find the mug.', tag: { api: 'no search' } },
        ],
      },
    },
  ],
  explainSimply:
    'You do not take down the old shop sign and then spend an hour painting a new one. You paint the new one while the old one hangs, and swap them in a moment.',
  costs:
    'For a while you need disk for two full copies, and the engine works harder while filling one of them. The job now has more steps, and sending changes to both indexes is easy to get wrong.',
  lesson: { track: 'ai', slug: 'rag-production' },
  bottleneck: 'engine',
};
