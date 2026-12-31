import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const ana: FlowNode = { id: 'ana', label: 'Ana', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const ben: FlowNode = { id: 'ben', label: 'Ben', x: 0.3, y: 7, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 9, y: 4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'custom names', x: 18.5, y: 4, w: 4.5, h: 2, kind: 'db' };

export const sameName: Scenario = {
  id: 'same-name',
  title: 'Two owners of one summer',
  situation:
    'Customers may pick their own link name, kept in a table of its own where `name` is a plain column. The API first looks for the name and saves it if nothing is found. Ana and Ben asked for `summer` in the same second, both were told yes, and the table now holds both.',
  question: 'How do you make sure one name can only belong to one person?',
  problem: {
    label: 'Two requests both find the name free, both save it, and the table holds it twice',
    w: 24,
    h: 10,
    nodes: [ana, ben, api, db],
    hops: [
      { from: 'ana', to: 'api', label: 'take summer', note: 'Ana asks for the name.' },
      { from: 'ben', to: 'api', label: 'take summer', note: 'Ben asks for it at the same moment.' },
      { from: 'api', to: 'db', label: 'is it free? x2', kind: 'data', note: 'Both requests look before either has saved, so both find nothing.' },
      { from: 'api', to: 'db', label: 'save x2', kind: 'data', note: 'Both rows are accepted.', set: { db: 'hot' }, tag: { db: 'two rows' } },
      { from: 'api', to: ['ana', 'ben'], label: 'yes', kind: 'response', note: 'Only one of them can get the visitors.' },
    ],
  },
  options: [
    {
      id: 'check-twice',
      text: 'Look for the name a second time, just before saving',
      correct: false,
      why: 'A check gives people a friendly message while they type, so it is worth having. A second one only narrows the gap between looking and saving. Another request can still save inside that gap.',
      flow: {
        label: 'Both requests check twice, still before either has saved, and both save the name',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'free? x2', kind: 'data', note: 'Each request looks once.' },
          { from: 'api', to: 'db', label: 'still free? x2', kind: 'data', note: 'Each looks again, and nobody has saved yet.' },
          { from: 'api', to: 'db', label: 'save x2', kind: 'data', note: 'The two saves follow.', tag: { db: 'two rows' } },
        ],
      },
    },
    {
      id: 'longer-names',
      text: 'Require longer names, so that two people rarely match',
      correct: false,
      why: 'Length matters for codes picked at random, where more characters mean fewer clashes. People choose names with meaning, such as `summer-sale`, and popular ones still collide. Rarely is also not never.',
      flow: {
        label: 'Two people choose the same longer name and both still save it',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'ana', to: 'api', label: 'summer-sale', note: 'Ana picks a longer name.' },
          { from: 'ben', to: 'api', label: 'summer-sale', note: 'The same season gives Ben the same idea.' },
          { from: 'api', to: 'db', label: 'save x2', kind: 'data', note: 'Both checks found it free, so both save.', tag: { db: 'two rows' } },
        ],
      },
    },
    {
      id: 'unique-rule',
      text: 'Add a unique rule on the name, so one save is refused',
      correct: true,
      why: 'Add `UNIQUE` to `name`, after sorting out the doubles already there. Postgres then accepts one save and rejects the other, however close together they arrive. Catch that error and answer “that name is taken” with status 409.',
      flow: {
        label: 'The database accepts the first save of the name and refuses the second',
        w: 24,
        h: 10,
        nodes: [ana, ben, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: 'save for Ana', kind: 'data', note: 'The first row goes in.' },
          { from: 'api', to: 'db', label: 'save for Ben', kind: 'data', note: 'The second has the same name, so the database rejects it.', set: { db: 'good' }, tag: { db: 'one owner' } },
          { from: 'api', to: 'ana', label: 'yours', kind: 'response', note: 'Ana has the name.' },
          { from: 'api', to: 'ben', label: '409 taken', kind: 'response', note: 'Ben hears the truth and picks another.' },
        ],
      },
    },
  ],
  explainSimply:
    'Two people look at an empty seat on a paper plan and both write their name on it. A booking system that allows one name per seat takes the first and turns the second away, even if they click together.',
  costs:
    'The API must treat the refusal as a normal answer, not a crash. As written the rule sees `Summer` and `summer` as different; if they should match, make it unique on `lower(name)`. Names also need keeping apart from the generated codes.',
  lesson: { track: 'backend', slug: 'schema-design' },
  bottleneck: 'db',
};
