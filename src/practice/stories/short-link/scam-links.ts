import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const scammer: FlowNode = { id: 'scam', label: 'scammer', x: 0.3, y: 0.5, w: 3.4, h: 2, kind: 'client' };
const visitor: FlowNode = { id: 'visitor', label: 'visitor', x: 0.3, y: 9.5, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 8.5, y: 5, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'links', x: 18.5, y: 9.5, w: 4.5, h: 2, kind: 'db' };

export const scamLinks: Scenario = {
  id: 'scam-links',
  title: 'Trusted name, fake bank',
  situation:
    'Mail filters have started to flag the shop’s short links, because some lead to fake bank pages. 80 accounts, each with a confirmed email address, made 5 links each at an ordinary pace, 400 in all. Many of the targets are on a public list of scam sites.',
  question: 'What do you add first?',
  problem: {
    label: 'A scammer makes a short link to a fake bank page, and a visitor who trusts the shop’s address is sent there',
    w: 24,
    h: 12,
    nodes: [scammer, visitor, api, db],
    hops: [
      { from: 'scam', to: 'api', label: 'shorten fake bank', note: 'One of 80 accounts makes one of its few links.' },
      { from: 'api', to: 'db', label: 'save link', kind: 'data', note: 'Any web address is accepted.' },
      { from: 'visitor', to: 'api', label: 'open link', note: 'The link carries the shop’s own name, so it looks safe.' },
      { from: 'api', to: 'visitor', label: 'to the fake bank', kind: 'error', note: 'The shop sends the visitor straight to the scam.', set: { visitor: 'hot' }, tag: { visitor: 'at risk' } },
    ],
  },
  options: [
    {
      id: 'link-limit',
      text: 'Allow each account to make no more than ten links a minute',
      correct: false,
      why: 'A limit is valuable against a script that makes thousands of links, and worth having. These accounts made 5 links each at a normal pace, so none of them would be stopped.',
      flow: {
        label: 'Each account stays well under the limit, so the scam links are still made and followed',
        w: 24,
        h: 12,
        nodes: [scammer, { ...visitor, tone: 'hot' }, api, db],
        hops: [
          { from: 'scam', to: 'api', label: '5 links', note: 'Five is well under ten.', tag: { api: 'under limit' } },
          { from: 'api', to: 'db', label: 'save links', kind: 'data', note: 'All of them are stored.' },
          { from: 'visitor', to: 'api', label: 'open link', note: 'A visitor clicks one.' },
          { from: 'api', to: 'visitor', label: 'to the fake bank', kind: 'error', note: 'Nothing has looked at where the link goes.', tag: { visitor: 'at risk' } },
        ],
      },
    },
    {
      id: 'confirm-email',
      text: 'Ask for a confirmed email address before anyone makes links',
      correct: false,
      why: 'Confirmed addresses raise the cost of making throwaway accounts in bulk. All 80 of these accounts have already confirmed one, so the rule changes nothing for them.',
      flow: {
        label: 'The scam accounts already have confirmed addresses and carry on',
        w: 24,
        h: 12,
        nodes: [scammer, { ...visitor, tone: 'hot' }, api, db],
        hops: [
          { from: 'scam', to: 'api', label: 'shorten fake bank', note: 'The account passes the new check at once.', tag: { api: 'email confirmed' } },
          { from: 'api', to: 'db', label: 'save link', kind: 'data', note: 'The link is stored as before.' },
          { from: 'visitor', to: 'api', label: 'open link', note: 'A visitor clicks it.' },
          { from: 'api', to: 'visitor', label: 'to the fake bank', kind: 'error', note: 'The visitor is still sent to the scam.', tag: { visitor: 'at risk' } },
        ],
      },
    },
    {
      id: 'screen-targets',
      text: 'Check targets at creation and again later; disable bad links',
      correct: true,
      why: 'Compare each new target with the list of scam sites and refuse the matches. A worker checks stored links again, because a page is often listed only after the link was made; a match is disabled in Postgres and removed from Redis. Run it over the existing links now.',
      flow: {
        label: 'Listed targets are refused when made, and a worker later disables links whose targets have since been listed',
        w: 24,
        h: 12,
        nodes: [
          scammer,
          { ...visitor, tone: 'hot' },
          api,
          db,
          { id: 'list', label: 'scam list', x: 18.5, y: 0.5, w: 4.5, h: 2, kind: 'external' },
          { id: 'worker', label: 'worker', x: 18.5, y: 5, w: 4.5, h: 2, kind: 'worker' },
        ],
        hops: [
          { from: 'scam', to: 'api', label: 'shorten fake bank', note: 'The scammer tries again.' },
          { from: 'api', to: 'list', label: 'listed?', note: 'The target is looked up before anything is saved.' },
          { from: 'api', to: 'scam', label: 'refused', kind: 'response', note: 'A listed address gets no short link.' },
          { from: 'worker', to: 'list', label: 'recheck old links', note: 'On a schedule, stored targets are checked against the newest list.' },
          { from: 'worker', to: 'db', label: 'disable matches', kind: 'data', note: 'Bad links are switched off, and their Redis entries are deleted.' },
          { from: 'api', to: 'visitor', label: 'link disabled', kind: 'response', note: 'A click on a disabled link goes nowhere.', set: { visitor: 'good' }, tag: { visitor: 'protected' } },
        ],
      },
    },
  ],
  explainSimply:
    'A shop lets people pin cards on its noticeboard. Staff check each card against a list of known cheats before it goes up, and walk past again later, taking down any that have since been found out.',
  costs:
    'A scam page too new to be listed still gets through until a later check catches it, and an honest link may be refused by mistake, so people need a way to appeal. Keep the creation limit and confirmed addresses too: they slow down bulk abuse. Look by hand at the unlisted links from those 80 accounts, and expect mail filters to take a while to trust your links again.',
  lesson: { track: 'system-design', slug: 'design-url-shortener' },
  bottleneck: 'visitor',
};
