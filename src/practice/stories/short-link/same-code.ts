import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const visitor: FlowNode = { id: 'visitor', label: 'visitor', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const one: FlowNode = { id: 'one', label: 'API server 1', x: 9, y: 1, w: 4.5, h: 2, kind: 'server' };
const two: FlowNode = { id: 'two', label: 'API server 2', x: 9, y: 7, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'links', x: 19, y: 4, kind: 'db' };

export const sameCode: Scenario = {
  id: 'same-code',
  title: 'The poster that opens the wrong page',
  situation:
    'Two API servers make short links, and each counts in its own memory, having started from the 5,000,000 links already stored. This morning both made link number 5,000,001, and saving a code that already exists replaces it. The link printed on a poster now opens someone’s gift list.',
  question: 'How should the servers number new links from now on?',
  problem: {
    label: 'Both servers make link number 5,000,001, the second save replaces the first, and the poster link opens the wrong page',
    w: 24,
    h: 10,
    nodes: [visitor, one, two, db],
    hops: [
      { from: 'one', to: 'db', label: 'save 5,000,001', kind: 'data', note: 'Server 1 saves the poster link under its next number.', tag: { db: 'poster page' } },
      { from: 'two', to: 'db', label: 'save 5,000,001', kind: 'data', note: 'Server 2 counted to the same number. Its gift list replaces the poster page.', set: { db: 'hot' }, tag: { db: 'overwritten' } },
      { from: 'visitor', to: 'one', label: 'open poster link', note: 'Someone types the code from the poster.' },
      { from: 'one', to: 'db', label: 'look up', kind: 'data', note: 'The code now has only one target stored.' },
      { from: 'db', to: 'one', label: 'gift list', kind: 'data', note: 'The database returns the page saved last.' },
      { from: 'one', to: 'visitor', label: 'wrong page', kind: 'error', note: 'The visitor lands on a stranger’s gift list.' },
    ],
  },
  options: [
    {
      id: 'longer-codes',
      text: 'Write longer codes, so that there are far more of them to use',
      correct: false,
      why: 'Longer codes help when you are running out of them, or when random codes clash too often. Here each code is just a number written out. Both servers still reach the same number, and the same number gives the same code however long it is.',
      flow: {
        label: 'With longer codes both servers still write the same next number the same way, and one link replaces the other',
        w: 24,
        h: 10,
        nodes: [visitor, one, two, { ...db, tone: 'hot' }],
        hops: [
          { at: ['one', 'two'], note: 'Codes now have more characters, but each server still counts alone.', tag: { one: 'next: 5,000,002', two: 'next: 5,000,002' } },
          { from: 'one', to: 'db', label: 'save long code', kind: 'data', note: 'Server 1 writes 5,000,002 as a long code.' },
          { from: 'two', to: 'db', label: 'save long code', kind: 'data', note: 'Server 2 writes the same number in the same way, so the codes match.', tag: { db: 'overwritten' } },
        ],
      },
    },
    {
      id: 'recount',
      text: 'Restart both servers, so that each counts the stored links again',
      correct: false,
      why: 'A recount can repair a single server whose counter has fallen behind. With two, both read the same total and carry on from the same place. Counting before every new link is no safer, since two servers can count at the same moment.',
      flow: {
        label: 'After a restart both servers read the same total and make the same next number',
        w: 24,
        h: 10,
        nodes: [visitor, one, two, { ...db, tone: 'hot' }],
        hops: [
          { from: 'db', to: ['one', 'two'], label: '5,000,001 links', kind: 'data', note: 'Both servers ask how many links are stored and get the same answer.' },
          { from: 'one', to: 'db', label: 'save 5,000,002', kind: 'data', note: 'Server 1 adds one and saves.' },
          { from: 'two', to: 'db', label: 'save 5,000,002', kind: 'data', note: 'Server 2 does the same sum, and replaces that link.', tag: { db: 'overwritten' } },
        ],
      },
    },
    {
      id: 'blocks',
      text: 'Hand each server its own block of numbers from one shared counter',
      correct: true,
      why: 'Keep one counter in Postgres and move it on by 1,000 in a single `UPDATE` each time a server asks. Each server then hands out its own block from memory, and no two blocks overlap. Start the counter at 5,000,002, above every number already used.',
      flow: {
        label: 'One counter hands each server a different block of numbers, so their links never collide',
        w: 24,
        h: 10,
        nodes: [visitor, one, two, { ...db, tone: 'hot' }],
        hops: [
          { from: 'one', to: 'db', label: 'need a block', note: 'Server 1 asks the counter, which moves on by 1,000.' },
          { from: 'db', to: 'one', label: 'from 5,000,002', kind: 'response', note: 'It may use 5,000,002 to 5,001,001.', tag: { one: 'own block' } },
          { from: 'two', to: 'db', label: 'need a block', note: 'Server 2 asks the same counter.' },
          { from: 'db', to: 'two', label: 'from 5,001,002', kind: 'response', note: 'Its block starts where the first one ends.', tag: { two: 'own block' } },
          { from: 'one', to: 'db', label: 'save 5,000,002', kind: 'data', note: 'No call to the counter is needed for each link.' },
          { from: 'two', to: 'db', label: 'save 5,001,002', kind: 'data', note: 'The two links get different codes.', set: { db: 'good' }, tag: { db: 'no clashes' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two ticket sellers each number tickets from memory, so two people end up with seat 12. Instead, each seller takes a numbered roll of tickets from one cupboard. No two rolls share a number.',
  costs:
    'New blocks depend on the counter being up, and a restarted server throws away the rest of its block, which leaves harmless gaps. As a backstop, put a unique rule on the code and make saving fail instead of replace. The fix does not bring the poster link back: you have to restore its target by hand.',
  lesson: { track: 'system-design', slug: 'unique-ids' },
  bottleneck: 'db',
};
