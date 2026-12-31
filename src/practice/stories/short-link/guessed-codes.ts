import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const stranger: FlowNode = { id: 'stranger', label: 'stranger', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 9.5, y: 3, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'gift lists', x: 19, y: 3, kind: 'db' };

export const guessedCodes: Scenario = {
  id: 'guessed-codes',
  title: 'A stranger reads the gift list',
  situation:
    'A gift list must open without a login for anyone who was sent its short link. Codes are the numbers 1, 2, 3 and so on. Someone who was sent `/4811` tried `/4812` and read another family’s list and delivery address.',
  question: 'How do you stop people finding lists they were never sent?',
  problem: {
    label: 'A stranger adds one to their own code and is shown another family’s gift list',
    w: 24,
    h: 8,
    nodes: [stranger, api, db],
    hops: [
      { from: 'stranger', to: 'api', label: 'open /4812', note: 'Their own link ends in 4811, so they try the next number.' },
      { from: 'api', to: 'db', label: 'find 4812', kind: 'data', note: 'There is no login, so the code is all the server has to go on.' },
      { from: 'db', to: 'api', label: 'another list', kind: 'data', note: 'The next list made after theirs has that number.' },
      { from: 'api', to: 'stranger', label: 'names and address', kind: 'error', note: 'A stranger now reads a family’s private list.', set: { api: 'hot' }, tag: { api: 'easy to guess' } },
    ],
  },
  options: [
    {
      id: 'random-code',
      text: 'Give every gift list a long new code that is picked at random',
      correct: true,
      why: 'Make about 16 letters and digits with a secure random source such as `crypto.randomBytes`, so that one code says nothing about any other. No owner can be checked here, so the link itself is the key, and it has to be far too hard to guess. Give existing lists new codes too, and switch the numbered ones off.',
      flow: {
        label: 'Lists have long random codes and the numbered codes are switched off, so a guess finds nothing',
        w: 24,
        h: 8,
        nodes: [stranger, { ...api, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'db', label: 'new random codes', kind: 'data', note: 'Every list gets a long random code, and the old numbers stop working.' },
          { from: 'stranger', to: 'api', label: 'open /4812', note: 'The stranger tries the next number again.' },
          { from: 'api', to: 'db', label: 'find 4812', kind: 'data', note: 'No list uses that code now.' },
          { from: 'api', to: 'stranger', label: '404', kind: 'response', note: 'Guessing a long random code is hopeless in practice.', set: { api: 'good' }, tag: { api: 'nothing to guess' } },
        ],
      },
    },
    {
      id: 'high-start',
      text: 'Start the numbers at a billion, so the early codes go unused',
      correct: false,
      why: 'A high start hides how few lists you have made so far. It does nothing against guessing: a person who holds code 1,000,004,811 still adds one and gets the next list.',
      flow: {
        label: 'With large numbers, adding one still opens the next list',
        w: 24,
        h: 8,
        nodes: [stranger, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'api', note: 'Codes now begin at a billion.', tag: { api: 'bigger numbers' } },
          { from: 'stranger', to: 'api', label: 'their code + 1', note: 'The stranger’s own link shows where the numbers are.' },
          { from: 'api', to: 'db', label: 'find next code', kind: 'data', note: 'The next list is right there.' },
          { from: 'api', to: 'stranger', label: 'another list', kind: 'error', note: 'Only the starting point has moved.', tag: { api: 'easy to guess' } },
        ],
      },
    },
    {
      id: 'letters',
      text: 'Write each number with letters and digits, so it looks jumbled',
      correct: false,
      why: 'Writing numbers with more symbols gives shorter links. The order stays: neighbouring numbers give neighbouring codes, often differing only in the last character. Anyone with a few links can spot the pattern.',
      flow: {
        label: 'Codes written with letters still follow each other, so changing the last character opens another list',
        w: 24,
        h: 8,
        nodes: [stranger, { ...api, tone: 'hot' }, db],
        hops: [
          { at: 'api', note: 'The same counter is now written with letters and digits.', tag: { api: 'shorter codes' } },
          { from: 'stranger', to: 'api', label: 'next character', note: 'The stranger changes the last character of their own code.' },
          { from: 'api', to: 'db', label: 'find that code', kind: 'data', note: 'It is simply the next number.' },
          { from: 'api', to: 'stranger', label: 'another list', kind: 'error', note: 'It looked random but was still in order.', tag: { api: 'easy to guess' } },
        ],
      },
    },
  ],
  explainSimply:
    'Parcels sit in unlocked lockers numbered in a row, so if yours is 48 you can open 49. Now each locker gets a huge number drawn out of a hat. Knowing yours tells you nothing about the others.',
  costs:
    'Anyone who receives or is forwarded a link can still open that list. The links get longer, links families have already sent stop working, and a new code must still be checked for a clash when it is saved. If the short link leads on to a list page, that page’s own address must be just as hard to guess.',
  lesson: { track: 'system-design', slug: 'unique-ids' },
  bottleneck: 'api',
};
