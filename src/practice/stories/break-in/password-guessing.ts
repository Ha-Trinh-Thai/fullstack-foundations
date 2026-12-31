import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shoppers: FlowNode = { id: 'shop', label: 'shoppers', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const source: FlowNode = { id: 'bot', label: 'one source', x: 0.3, y: 6, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'login API', x: 19, y: 3.5, kind: 'server' };

export const passwordGuessing: Scenario = {
  id: 'password-guessing',
  title: 'Thousands of logins a minute',
  situation:
    'One source is sending 3,000 login attempts a minute, while real shoppers send about 60. It tries one or two common passwords on each of thousands of accounts, and a few attempts have succeeded.',
  question: 'What do you put in place?',
  problem: {
    label: 'One source sends thousands of login attempts and every one is checked',
    w: 24,
    h: 10,
    nodes: [shoppers, source, api],
    hops: [
      { from: 'shop', to: 'api', label: '60 a minute', note: 'Real shoppers log in now and then.' },
      { from: 'bot', to: 'api', label: '3,000 a minute', note: 'One source tries common passwords across many accounts.' },
      { at: 'api', note: 'Every attempt is checked, however many have just failed.', set: { api: 'hot' }, tag: { api: 'no limit' } },
      { from: 'api', to: 'bot', label: 'a few get in', kind: 'error', note: 'With enough tries, some weak passwords match.' },
    ],
  },
  options: [
    {
      id: 'limit-both',
      text: 'Limit failed logins for each source and for each account',
      correct: true,
      why: 'The source limit stops this flood cheaply with 429, and the account limit slows guessing at one person from many places. Slow down or challenge instead of locking for good. Slow or widely spread guessing can still slip under both, so watch the failure rate and offer a second login step. Accounts already entered need a password reset and their sessions ended.',
      flow: {
        label: 'A limiter turns away most attempts from one source and also watches each account',
        w: 24,
        h: 10,
        nodes: [shoppers, source, { ...api, tone: 'hot' }, { id: 'limit', label: 'rate limiter', sub: 'source + account', x: 9.5, y: 3.5, w: 4.5, h: 2, kind: 'pattern' }],
        hops: [
          { from: 'shop', to: 'limit', label: '60 a minute', note: 'Ordinary logins stay well under both limits.' },
          { from: 'bot', to: 'limit', label: '3,000 a minute', note: 'The source soon passes 5 failures in a minute.' },
          { from: 'limit', to: 'bot', label: '429', kind: 'error', note: 'Further tries are refused for a while, before any password is checked.', tag: { limit: '5 per min' } },
          { at: 'limit', note: 'Each account also has its own count, so many sources cannot hammer one person.', tag: { limit: 'per account too' } },
          { from: 'limit', to: 'api', label: 'normal logins', note: 'The login API now does ordinary work.', set: { api: 'good' }, tag: { api: 'calm' } },
        ],
      },
    },
    {
      id: 'lock-forever',
      text: 'Lock an account for good after 3 failed logins',
      correct: false,
      why: 'A lock does stop repeated guessing at one account. Here the source tries only one or two passwords per account, so the lock never happens. Anyone can also lock out a real shopper on purpose by failing three times with their email.',
      flow: {
        label: 'Two guesses per account never lock it, while three failures can lock out a real shopper',
        w: 24,
        h: 10,
        nodes: [shoppers, source, { ...api, tone: 'hot' }],
        hops: [
          { from: 'bot', to: 'api', label: '2 per account', note: 'The source moves on before the third try.', set: { api: 'hot' }, tag: { api: 'no lock' } },
          { from: 'api', to: 'bot', label: 'a few get in', kind: 'error', note: 'The guessing works as before.' },
          { from: 'bot', to: 'api', label: '3 wrong on Ana', note: 'It could also fail on purpose with her email.', tag: { api: 'Ana locked' } },
          { from: 'api', to: 'shop', label: 'locked out', kind: 'error', note: 'Ana has the right password and cannot get in.' },
        ],
      },
    },
    {
      id: 'longer-passwords',
      text: 'Require longer passwords from now on',
      correct: false,
      why: 'Longer passwords, and refusing known breached ones, make guessing much less likely to work, and are worth doing. A new rule applies when a password is next set, though. Existing weak ones stay, and the flood of attempts carries on.',
      flow: {
        label: 'New rules apply to new passwords, so old weak ones are still being guessed',
        w: 24,
        h: 10,
        nodes: [shoppers, source, { ...api, tone: 'hot' }],
        hops: [
          { from: 'shop', to: 'api', label: 'new signup', note: 'New accounts must choose a longer password.' },
          { from: 'bot', to: 'api', label: '3,000 a minute', note: 'The source targets accounts that already exist.' },
          { at: 'api', note: 'Old passwords have not changed, and nothing slows the tries.', set: { api: 'hot' }, tag: { api: 'no limit' } },
          { from: 'api', to: 'bot', label: 'a few get in', kind: 'error', note: 'Weak old passwords still match.' },
        ],
      },
    },
  ],
  explainSimply:
    'A doorman notices both a stranger trying key after key on many doors, and many strangers crowding one door. In either case he makes them wait, without nailing the door shut on the person who lives there.',
  costs:
    'People sharing one address, such as an office, can be slowed by each other, and a shopper under attack may have to wait or pass a challenge. With several API servers, the counts need a shared store.',
  lesson: { track: 'system-design', slug: 'authentication' },
  bottleneck: 'api',
};
