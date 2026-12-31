import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const maker: FlowNode = { id: 'maker', label: 'customer', x: 0.3, y: 1, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 9, y: 1, w: 4.5, h: 2, kind: 'server' };
const counter: FlowNode = { id: 'counter', label: 'counter', sub: 'Postgres', x: 19, y: 1, w: 4.5, h: 2, kind: 'db' };
const spare: Omit<FlowNode, 'id' | 'label'> = { x: 19, y: 7.5, w: 4.5, h: 2, kind: 'db' };

export const counterDown: Scenario = {
  id: 'counter-down',
  title: 'Two hours without new links',
  situation:
    'The counter that hands out blocks of numbers now runs on a small Postgres machine of its own, and last night its disk died. Old links kept working, but the API servers used up their blocks within minutes. Nobody could make a link for 2 hours while a new machine was set up.',
  question: 'What do you set up so that the next dead machine costs far less?',
  problem: {
    label: 'The counter machine dies, the servers run out of numbers and new links are refused',
    w: 24,
    h: 4,
    nodes: [maker, api, counter],
    hops: [
      { at: 'counter', note: 'The disk fails and the machine stops.', set: { counter: 'down' }, tag: { counter: 'dead' } },
      { from: 'api', to: 'counter', label: 'need a block', kind: 'error', note: 'A server has used its numbers and cannot get more.', set: { api: 'hot' }, tag: { api: 'no numbers' } },
      { from: 'maker', to: 'api', label: 'new link', note: 'A customer tries to make a link.' },
      { from: 'api', to: 'maker', label: 'error', kind: 'error', note: 'This goes on until someone builds a new machine.' },
    ],
  },
  options: [
    {
      id: 'standby',
      text: 'Keep a second copy running, ready to take over',
      correct: true,
      why: 'A hot standby on another machine receives every change and can take over in about a minute if failover is automatic and tested. Make the replication synchronous, so a confirmed block is never missing from the copy and handed out twice. Each counter update then waits a moment longer, which is cheap at one per 1,000 links.',
      flow: {
        label: 'A standby holds the same counter, takes over when the first machine dies and links are made again',
        w: 24,
        h: 11,
        nodes: [maker, { ...api, tone: 'hot' }, counter, { ...spare, id: 'standby', label: 'standby' }],
        hops: [
          { from: 'counter', to: 'standby', label: 'every change', kind: 'data', note: 'The copy has each new counter value before the server is told.', tag: { standby: 'in step' } },
          { at: 'counter', note: 'The first machine dies.', set: { counter: 'down' }, tag: { counter: 'dead' } },
          { at: 'standby', note: 'Health checks notice, and the copy is promoted.', set: { standby: 'active' }, tag: { standby: 'now in charge' } },
          { from: 'api', to: 'standby', label: 'need a block', note: 'The servers reconnect to the new counter.' },
          { from: 'api', to: 'maker', label: 'new link', kind: 'response', note: 'Customers may notice a short pause.', set: { api: 'good' }, tag: { api: 'making links' } },
        ],
      },
    },
    {
      id: 'nightly-backup',
      text: 'Copy the counter off each night, ready to restore',
      correct: false,
      why: 'Backups are essential, since a standby also copies your mistakes. As the way to get going again they are slow, and last night’s counter is behind by a whole day of blocks. Restored as it is, it hands out numbers that already belong to links.',
      flow: {
        label: 'The restored counter is a day old and hands out numbers that are already used',
        w: 24,
        h: 11,
        nodes: [maker, { ...api, tone: 'hot' }, counter, { ...spare, id: 'backup', label: 'backup' }],
        hops: [
          { at: 'counter', note: 'The machine dies.', set: { counter: 'down' }, tag: { counter: 'dead' } },
          { from: 'backup', to: 'counter', label: 'restore', kind: 'data', note: 'A new machine is loaded from last night’s copy.', set: { counter: 'hot' }, tag: { counter: 'a day behind' } },
          { from: 'api', to: 'counter', label: 'need a block', note: 'The counter offers numbers it gave out yesterday.' },
          { from: 'api', to: 'maker', label: 'save fails', kind: 'error', note: 'The database refuses to save a code that is already there.', tag: { api: 'clashes' } },
        ],
      },
    },
    {
      id: 'count-alone',
      text: 'Let each server count onward if the counter is silent',
      correct: false,
      why: 'Carrying on alone keeps a service up when its servers cannot collide. Here the number after one server’s block is the start of another block, which some server has had or will get once the counter is back. Their links would clash.',
      flow: {
        label: 'A server counting past its own block runs into numbers that belong to another server',
        w: 24,
        h: 4,
        nodes: [maker, { ...api, tone: 'hot' }, counter],
        hops: [
          { at: 'counter', note: 'The machine dies.', set: { counter: 'down' }, tag: { counter: 'dead' } },
          { at: 'api', note: 'Each server adds one to its last number and goes on.', tag: { api: 'guessing' } },
          { from: 'maker', to: 'api', label: 'new link', note: 'A customer makes a link.' },
          { from: 'api', to: 'maker', label: 'save fails', kind: 'error', note: 'The number was already used from another server’s block.', tag: { api: 'clashes' } },
        ],
      },
    },
  ],
  explainSimply:
    'One clerk holds the only book of ticket numbers, and when she is ill nobody can sell. A deputy at the next desk copies every entry as it is made. If she is away, the deputy carries on from the same line.',
  costs:
    'You pay for a second machine that mostly waits, and with synchronous replication counter updates stall if the standby is unreachable, unless you allow running without it for a while. Failover needs rehearsing, and the two machines should not share the same rack or power.',
  lesson: { track: 'system-design', slug: 'redundancy' },
  bottleneck: 'api',
};
