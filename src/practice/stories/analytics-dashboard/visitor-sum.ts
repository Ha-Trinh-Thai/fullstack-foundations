import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'owner', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const dash: FlowNode = { id: 'dash', label: 'dashboard', x: 6, y: 3.5, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 12.5, y: 3.5, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 19.5, y: 3.5, w: 4, h: 2, kind: 'db' };

export const visitorSum: Scenario = {
  id: 'visitor-sum',
  title: 'More visitors than people',
  situation:
    '“Visitors this month” says 12 million, the sum of 30 daily counts of about 400,000, but a one-off check found only about 5 million people. Since the start of this month the shop deletes visitor ids every night and keeps only each day’s count. Last month’s ids, kept until then, showed people coming back far more often during the sale than usual.',
  question: 'How should the dashboard get a truthful monthly figure from now on?',
  problem: {
    label: 'Thirty daily visitor counts are added, so returning people are counted again and again',
    w: 24,
    h: 8,
    nodes: [owner, dash, api, db],
    hops: [
      { from: 'dash', to: 'api', label: 'month visitors?', note: 'The dashboard asks for this month’s visitors.' },
      { from: 'api', to: 'db', label: '30 daily counts', note: 'Only a number is stored for each day, not who came.' },
      { from: 'db', to: 'api', label: 'about 400,000 each', kind: 'response', note: 'A regular who came on 10 days is inside 10 of these numbers.' },
      { at: 'api', note: 'Thirty days of about 400,000 add up to 12 million.', tag: { api: '30 × 400k' } },
      { from: 'api', to: 'dash', label: '12 million', kind: 'response', note: 'That counts visits by day, while the label promises people.', set: { dash: 'hot' }, tag: { dash: '12M?' } },
    ],
  },
  options: [
    {
      id: 'average-days',
      text: 'Show the average of the 30 daily counts as the month’s figure',
      correct: false,
      why: 'The average is a good answer to “how busy is a usual day?”. It says about 400,000, while the month brought about 5 million different people, because each day sees only some of them.',
      flow: {
        label: 'The average of the daily counts shows about 400,000 for the whole month',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { from: 'api', to: 'db', label: '30 daily counts', note: 'The same numbers are read.' },
          { at: 'api', note: '12 million divided by 30 is 400,000.', tag: { api: '÷ 30' } },
          { from: 'api', to: 'dash', label: 'about 400,000', kind: 'response', note: 'This is one typical day, far fewer than came in a month.', tag: { dash: '400k, not 5M' } },
        ],
      },
    },
    {
      id: 'divide-by-rate',
      text: 'Divide the sum by last month’s average visits for each person',
      correct: false,
      why: 'A steady ratio can give a rough estimate for a quick look. This one moved a lot with the sale, so last month’s number does not describe this month, and the result can be badly off with no warning.',
      flow: {
        label: 'Last month’s return rate is applied to this month and gives a wrong estimate',
        w: 24,
        h: 8,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db],
        hops: [
          { at: 'api', note: 'The API saves last month’s visits per person, from the sale.', tag: { api: 'sale’s ratio' } },
          { from: 'api', to: 'db', label: '30 daily counts', note: 'The daily counts are added as before.' },
          { at: 'api', note: 'The 12 million is divided by a ratio that belongs to a different month.' },
          { from: 'api', to: 'dash', label: 'a guess', kind: 'response', note: 'It looks exact, but nobody can tell how far off it is.', tag: { dash: 'how wrong?' } },
        ],
      },
    },
    {
      id: 'sketches',
      text: 'Save a small summary of who came each day, and merge the 30',
      correct: true,
      why: 'Before the ids are deleted, build a HyperLogLog sketch of each day’s visitors: a few KB that estimates how many different ids it has seen. Sketches can be merged, and someone who appears in several days still counts once. The answer is close, about 1% off.',
      flow: {
        label: 'A sketch per day is stored and thirty sketches are merged into about 5 million',
        w: 24,
        h: 11,
        nodes: [owner, { ...dash, tone: 'hot' }, api, db, { id: 'days', label: 'day sketches', sub: 'a few KB each', x: 19.5, y: 8.2, w: 4, h: 2, kind: 'db' }],
        hops: [
          { from: 'db', to: 'days', label: 'sketch of today', kind: 'data', note: 'Each night, before the ids go, they are folded into that day’s sketch.' },
          { from: 'dash', to: 'api', label: 'month visitors?', note: 'Once 30 sketches exist, the question can be answered.' },
          { from: 'api', to: 'days', label: 'get 30 sketches', note: 'The API reads one sketch per day.' },
          { from: 'days', to: 'api', label: '30 sketches', kind: 'response', note: 'Merging them behaves like pooling the people, so repeats add nothing.' },
          { from: 'api', to: 'dash', label: 'about 5 million', kind: 'response', note: 'The figure now counts people, give or take about 1%.', set: { dash: 'good' }, tag: { dash: 'about 5 million' } },
        ],
      },
    },
  ],
  explainSimply:
    'If you add up daily head counts, your neighbour is counted again every time she drops in. Instead, picture a board of lamps for each day, where a person always lights the same lamp. Lay the 30 boards on top of each other: a lamp lit on ten days is still one lamp, and the pattern tells you roughly how many people came.',
  costs:
    'The figure is an estimate, fine for a chart and wrong for billing, and it works only if a browser keeps the same id from day to day; someone who uses a phone and a laptop still counts twice. Days whose ids are already deleted cannot be rebuilt, so a full month is right only after 30 nights. If you are allowed to keep ids, an exact distinct count is simpler, though slower.',
  lesson: { track: 'system-design', slug: 'design-analytics-dashboard' },
  bottleneck: 'dash',
};
