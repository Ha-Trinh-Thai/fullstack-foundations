import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'Express API', x: 0.3, y: 4.5, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'users table', x: 9.5, y: 0.5, w: 4.5, h: 2, kind: 'db' };
const thief: FlowNode = { id: 'thief', label: 'thief', x: 19, y: 4.5, kind: 'external' };

export const leakedPasswords: Scenario = {
  id: 'leaked-passwords',
  title: 'The users table got out',
  situation:
    'A copy of the users table has leaked, and you cannot rule out that the thief reached the server’s files too. Each password is stored as one round of a fast hash, with no salt, and accounts are already being taken over. You will force everyone to set a new password.',
  question: 'How should the new passwords be stored?',
  problem: {
    label: 'A thief with a copy of the table guesses passwords very fast and finds matches',
    w: 24,
    h: 8,
    nodes: [api, db, thief],
    hops: [
      { from: 'api', to: 'db', label: 'fast hash', kind: 'data', note: 'At signup the shop saved a quick fingerprint of each password.' },
      { from: 'db', to: 'thief', label: 'copy', kind: 'error', note: 'The table leaks.', set: { db: 'hot' }, tag: { db: 'leaked' } },
      { at: 'thief', note: 'The thief hashes likely passwords, billions a second, and looks for matches.', tag: { thief: 'billions / s' } },
      { at: 'thief', note: 'People with the same password have the same hash, so they fall together.', tag: { thief: 'cracked' } },
    ],
  },
  options: [
    {
      id: 'encrypt',
      text: 'Encrypt the passwords with a key kept on the server',
      correct: false,
      why: 'Encryption is right for data you must read back later. A password only has to be checked, never read. The API needs the key to check logins, so a thief who reaches both the table and the key gets every password at once.',
      flow: {
        label: 'The thief copies the table and the key, and decrypts every password',
        w: 24,
        h: 8,
        nodes: [api, { ...db, tone: 'hot' }, thief],
        hops: [
          { from: 'api', to: 'db', label: 'encrypted', kind: 'data', note: 'New passwords are saved encrypted.' },
          { from: 'db', to: 'thief', label: 'copy', kind: 'error', note: 'A later break-in copies the table again.' },
          { from: 'api', to: 'thief', label: 'the key', kind: 'error', note: 'It also reaches the server that must hold the key.', tag: { thief: 'has key' } },
          { at: 'thief', note: 'Encryption runs backwards with the key, so every password is readable, strong ones too.', set: { db: 'down' }, tag: { db: 'all readable' } },
        ],
      },
    },
    {
      id: 'slow-salted',
      text: 'Use a slow, salted password hash such as Argon2id',
      correct: true,
      why: 'Each guess now costs real time and memory, and a random salt per user means every account must be attacked separately. Reset the leaked accounts’ passwords and end their sessions, because changing storage does nothing for the copy already out. Weak passwords can still be guessed, only far more slowly.',
      flow: {
        label: 'New passwords are stored as slow salted hashes, so a later copy is far harder to crack',
        w: 24,
        h: 8,
        nodes: [api, { ...db, tone: 'hot' }, thief],
        hops: [
          { at: 'api', note: 'After the forced reset, each new password gets its own random salt and a slow hash.', tag: { api: 'Argon2id' } },
          { from: 'api', to: 'db', label: 'salt + slow hash', kind: 'data', note: 'The same password now looks different for each user.' },
          { from: 'db', to: 'thief', label: 'later copy', kind: 'error', note: 'Suppose the table leaked again.' },
          { at: 'thief', note: 'Guessing drops from billions a second to thousands, for one account at a time.', tag: { thief: 'very slow', db: 'hard to crack' }, set: { db: 'good' } },
        ],
      },
    },
    {
      id: 'hash-twice',
      text: 'Run the fast hash twice on each password',
      correct: false,
      why: 'Repeating a hash is the idea behind some slow password hashes, but they repeat it hundreds of thousands of times, with a salt. Twice only halves the thief’s speed. Identical passwords still give identical hashes.',
      flow: {
        label: 'Hashing twice barely slows the guessing',
        w: 24,
        h: 8,
        nodes: [api, { ...db, tone: 'hot' }, thief],
        hops: [
          { from: 'api', to: 'db', label: 'hash of hash', kind: 'data', note: 'The shop now does the quick step twice.' },
          { from: 'db', to: 'thief', label: 'copy', kind: 'error', note: 'A later leak copies the table.' },
          { at: 'thief', note: 'The thief does two steps per guess and still tries billions a second.', tag: { thief: 'billions / s' } },
          { at: 'db', note: 'Weak passwords still fall in moments.', set: { db: 'hot' }, tag: { db: 'still cracked' } },
        ],
      },
    },
  ],
  explainSimply:
    'The shop should not keep your key, only a way to tell whether a key fits. Make each try of a key take a long moment, and give every lock its own shape, and a thief has to work on one door at a time, slowly.',
  costs:
    'Every login now spends real server time and memory on purpose, so login attempts need limits or a flood of them can tie up the server. The cost setting has to be reviewed and raised as hardware gets faster.',
  lesson: { track: 'backend', slug: 'password-hashing' },
  bottleneck: 'db',
};
