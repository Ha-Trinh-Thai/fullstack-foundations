import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const requests: FlowNode = { id: 'requests', label: 'slot requests', sub: '40', x: 0.3, y: 3, w: 4.4, h: 2, kind: 'plain' };
const planner: FlowNode = { id: 'planner', label: 'planner', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'worker' };
const van: FlowNode = { id: 'van', label: 'van plan', x: 19, y: 3, w: 4.2, h: 2, kind: 'plain' };

export const mostDeliveries: Scenario = {
  id: 'most-deliveries',
  title: 'One van, forty slots',
  situation:
    'One van must serve as many as possible of 40 requested delivery slots, which may not overlap but may touch, since driving time is inside each slot. Among them are an all-day slot that starts before all others, and the shortest slot of all, which cuts into two slots that fit each other and clash with nothing else but the all-day one. The planner tries every possible selection, about 1.1 trillion, and never finishes in time.',
  question: 'Which rule should the planner use to choose?',
  problem: {
    label: 'The planner tries every selection of the 40 slots to find the largest one that fits',
    w: 24,
    h: 10.5,
    nodes: [requests, planner, van],
    hops: [
      { from: 'requests', to: 'planner', label: '40 slots', kind: 'data', note: 'The day’s requests arrive.' },
      { at: 'planner', note: 'Each slot is in or out, which gives 2 to the power of 40 selections.', set: { planner: 'hot' }, tag: { planner: '1.1 trillion' } },
      { at: 'planner', note: 'Even at one step each, that is over 3 hours.' },
      { from: 'planner', to: 'van', label: 'no plan', kind: 'error', note: 'The van has to leave without one.' },
    ],
  },
  options: [
    {
      id: 'shortest',
      text: 'Take the shortest slot that still fits, repeat',
      correct: false,
      why: 'Short slots use little of the day, so this often does well and is fast. But the shortest slot here overlaps two others. Taking it gives one delivery where two were possible.',
      flow: {
        label: 'Taking the short slot first blocks two others that would both have fitted',
        w: 24,
        h: 10.5,
        nodes: [requests, { ...planner, tone: 'hot' }, van],
        hops: [
          { from: 'requests', to: 'planner', label: 'by length', kind: 'data', note: 'Slots are sorted from shortest to longest.' },
          { at: 'planner', note: 'The one-hour slot is taken and both its neighbours are lost.', tag: { planner: '1 in, 2 out' } },
          { from: 'planner', to: 'van', label: 'one short', kind: 'error', note: 'The plan is quick but not the largest.', tag: { van: 'not most' } },
        ],
      },
    },
    {
      id: 'first-start',
      text: 'Take the earliest-starting slot that still fits',
      correct: false,
      why: 'Filling the day from the morning on is natural and fast. But the all-day slot starts before all others and blocks everything. The van makes a single delivery.',
      flow: {
        label: 'Taking the earliest start picks the all-day slot and shuts out all others',
        w: 24,
        h: 10.5,
        nodes: [requests, { ...planner, tone: 'hot' }, van],
        hops: [
          { from: 'requests', to: 'planner', label: 'by start', kind: 'data', note: 'Slots are sorted by when they begin.' },
          { at: 'planner', note: 'The all-day slot comes first, so it is taken.', tag: { planner: 'all day' } },
          { from: 'planner', to: 'van', label: '1 delivery', kind: 'error', note: 'No other slot fits around it.', tag: { van: 'just one' } },
        ],
      },
    },
    {
      id: 'ends-first',
      text: 'Take the slot that ends first, again and again',
      correct: true,
      why: 'Sort by end time, then take each slot that starts no earlier than the last one taken ends. Ending first leaves the most day for the rest, and swapping it into any best plan never lowers the count. It is one sort and one pass.',
      flow: {
        label: 'Slots are taken in order of their end whenever they start after the last one ended',
        w: 24,
        h: 10.5,
        nodes: [requests, { ...planner, tone: 'hot' }, van],
        hops: [
          { from: 'requests', to: 'planner', label: 'by end', kind: 'data', note: 'Slots are sorted by when they finish.' },
          { at: 'planner', note: 'The one that frees the van soonest is taken.', tag: { planner: 'take' } },
          { at: 'planner', note: 'Slots that began before that moment are skipped, and the next fitting one is taken.', tag: { planner: '40 checks' } },
          { from: 'planner', to: 'van', label: 'fullest plan', kind: 'response', note: 'No other selection has more deliveries.', set: { planner: 'good' }, tag: { planner: 'instant' } },
        ],
      },
    },
  ],
  explainSimply:
    'To fit the most meetings into one room, always accept the one that will be over soonest. That leaves the longest stretch free for the others.',
  costs:
    'It counts deliveries only. If some are worth more, or the drive depends on which slot came before, this rule can give a poor plan and another method is needed.',
  lesson: { track: 'generic-cs', slug: 'interval-scheduling' },
  bottleneck: 'planner',
};
