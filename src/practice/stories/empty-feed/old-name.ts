import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'reader', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 8, y: 4, w: 4, h: 2, kind: 'server' };
const posts: FlowNode = { id: 'posts', label: 'posts', sub: 'and feed copies', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const users: FlowNode = { id: 'users', label: 'users table', sub: 'Postgres', x: 19, y: 7.5, w: 4.5, h: 2, kind: 'db' };
const job: FlowNode = { id: 'job', label: 'nightly job', x: 8, y: 7.5, w: 4, h: 2, kind: 'worker' };
const nodes = [reader, api, posts, users];

export const oldName: Scenario = {
  id: 'old-name',
  title: 'Who is Sam Green?',
  situation:
    'A seller renamed her profile from Sam Green to Green Studio, yet her 4,000 older posts still say Sam Green. Each post, and each copy of it in a feed, was given her id and also the name she had when she wrote it. Members may rename themselves whenever they like, and the new name should show everywhere on the next load.',
  question: 'What do you change so that a rename shows everywhere at once?',
  problem: {
    label: 'The users table has the new name, but every old post carries its own copy of the old one',
    w: 24,
    h: 10,
    nodes,
    hops: [
      { from: 'api', to: 'users', label: 'rename', kind: 'data', note: 'One row changes, and it is correct at once.' },
      { at: 'posts', note: 'The copies written earlier do not change.', tag: { posts: '4,000 old' } },
      { from: 'reader', to: 'api', label: 'open feed', note: 'A reader scrolls past an older post.' },
      { from: 'api', to: 'posts', label: 'read posts', kind: 'data', note: 'The name is taken from the post itself.' },
      { from: 'api', to: 'reader', label: 'Sam Green', kind: 'error', note: 'The reader sees a name that no longer exists.', set: { reader: 'hot' } },
    ],
  },
  options: [
    {
      id: 'nightly-fix',
      text: 'Run a job every night that corrects the old copies',
      correct: false,
      why: 'A repair job is useful for cleaning up copies that have already drifted. It runs once a night, so a rename at nine in the morning stays wrong all day. Feed copies need correcting too, and each new place that copies the name joins the list.',
      flow: {
        label: 'The old name stays visible until the job runs at night',
        w: 24,
        h: 10,
        nodes: [...nodes, job],
        hops: [
          { at: 'job', note: 'The job is set to run tonight.', tag: { job: '02:00' } },
          { from: 'api', to: 'users', label: 'rename', kind: 'data', note: 'A member renames herself this morning.' },
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader loads the page a minute later.' },
          { from: 'api', to: 'reader', label: 'old name', kind: 'error', note: 'It stays until the night run.', set: { reader: 'hot' } },
        ],
      },
    },
    {
      id: 'by-id',
      text: 'Look the name up by the author’s id when shown',
      correct: true,
      why: 'The name is a fact about the user, so keep it in one place, her row in `users`. When a feed is served, the API collects the author ids on the page and reads their current names in one query by primary key. The copied name is ignored, so old and new posts agree straight away.',
      flow: {
        label: 'Each feed load reads the current names of its authors from the users table',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the page.' },
          { from: 'api', to: 'posts', label: 'read 20 posts', kind: 'data', note: 'Each one says who wrote it, by id.' },
          { from: 'api', to: 'users', label: 'names for ids', kind: 'data', note: 'One query covers every author on the page.' },
          { from: 'users', to: 'api', label: 'Green Studio', kind: 'response', note: 'This row is the only place a rename has to change.' },
          { from: 'api', to: 'reader', label: 'new name', kind: 'response', note: 'Her oldest posts show it too.', set: { reader: 'good' }, tag: { reader: 'up to date' } },
        ],
      },
    },
    {
      id: 'yearly-limit',
      text: 'Allow each member to rename only once a year',
      correct: false,
      why: 'A limit can be sensible against people who keep changing names to confuse others. It only makes the problem rarer. After that one rename, all the older posts are still wrong, and members were promised they could rename when they like.',
      flow: {
        label: 'With fewer renames, each one still leaves the old posts wrong',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'api', to: 'users', label: 'one rename', kind: 'data', note: 'She uses her one change for the year.', tag: { users: 'locked' } },
          { from: 'reader', to: 'api', label: 'open feed', note: 'A reader sees one of her older posts.' },
          { from: 'api', to: 'posts', label: 'read posts', kind: 'data', note: 'The post still holds its own copy.' },
          { from: 'api', to: 'reader', label: 'Sam Green', kind: 'error', note: 'Nothing has corrected it.', set: { reader: 'hot' } },
        ],
      },
    },
  ],
  explainSimply:
    'If you write a friend’s phone number on every page of your diary, a new number means hunting through them all. Write it once in your contacts, and on each page just write who to call.',
  costs:
    'Every feed load needs the names, so it does one more query, which you may later cache briefly, at the price of a short delay after a rename. The copied names should be removed from the code and then the table, so that nobody reads them by mistake.',
  lesson: { track: 'backend', slug: 'schema-design' },
  bottleneck: 'reader',
};
