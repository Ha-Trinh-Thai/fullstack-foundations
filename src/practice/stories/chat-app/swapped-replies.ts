import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'clock 4 min slow', x: 0.3, y: 0.8, w: 4.5, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', sub: 'clock right', x: 0.3, y: 6, w: 4.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'messages', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const swappedReplies: Scenario = {
  id: 'swapped-replies',
  title: 'The answer comes before the question',
  situation:
    'In some chats, the shopper’s answers appear above the questions they reply to. The page sorts messages by the time on the sender’s own computer, and one affected shopper, in the same time zone as the shop, has a laptop running 4 minutes slow while the staff clocks are right.',
  question: 'How do you get every chat to read correctly?',
  problem: {
    label: 'The staff question is stamped 10:00 and the later answer is stamped 09:57, so the answer is shown first',
    w: 24,
    h: 9,
    nodes: [shopper, staff, api, db],
    hops: [
      { from: 'staff', to: 'api', label: '“Size?” 10:00', note: 'The staff member asks at 10:00, by a correct clock.' },
      { from: 'shop', to: 'api', label: '“Medium” 09:57', note: 'The shopper answers a minute later, at 10:01, but the laptop says 09:57.' },
      { from: 'api', to: 'db', label: 'save both', kind: 'data', note: 'Each message is stored with the time its sender gave.' },
      { from: 'api', to: 'staff', label: 'sorted by time', kind: 'response', note: '09:57 is before 10:00, so the answer is placed above the question.', set: { staff: 'hot' }, tag: { staff: 'answer first' } },
    ],
  },
  options: [
    {
      id: 'use-utc',
      text: 'Convert every time to UTC before the page sends it',
      correct: false,
      why: 'UTC fixes mix-ups between time zones, and it is a good habit. These two share a time zone, and a clock that is 4 minutes slow is still 4 minutes slow after converting.',
      flow: {
        label: 'Both times are converted to UTC and the slow clock is still 4 minutes behind',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { from: 'staff', to: 'api', label: '10:00 as UTC', note: 'The question is converted before sending.' },
          { from: 'shop', to: 'api', label: '09:57 as UTC', note: 'The answer is converted too, from a clock that was already wrong.' },
          { from: 'api', to: 'db', label: 'save both', kind: 'data', note: 'The gap between the two times has not changed.' },
          { from: 'api', to: 'staff', label: 'sorted by time', kind: 'response', note: 'The answer still sorts above the question.', set: { staff: 'hot' }, tag: { staff: 'answer first' } },
        ],
      },
    },
    {
      id: 'server-numbers',
      text: 'Number each chat’s messages on the server and sort by that',
      correct: true,
      why: 'One place now decides the order, so no sender’s clock matters. Keep a counter row for each chat in Postgres, add 1 and read the new number in a single `UPDATE … RETURNING`, and save the message in the same transaction. A second server then waits its turn, so no number is used twice.',
      flow: {
        label: 'The server gives the question number 41 and the answer number 42, and the page sorts by number',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { from: 'staff', to: 'api', label: '“Size?”', note: 'The question arrives first.' },
          { from: 'api', to: 'db', label: 'save as #41', kind: 'data', note: 'The server takes the next number for this chat and saves the message with it.' },
          { from: 'shop', to: 'api', label: '“Medium”', note: 'The answer arrives, still carrying a wrong time that nobody sorts by.' },
          { from: 'api', to: 'db', label: 'save as #42', kind: 'data', note: 'It gets the next number.' },
          { from: 'api', to: 'staff', label: '#41, #42', kind: 'response', note: 'Every screen sorts by number, so the question comes first.', set: { staff: 'good' }, tag: { staff: 'reads right' } },
        ],
      },
    },
    {
      id: 'sync-staff',
      text: 'Set the staff computers’ clocks from a time server',
      correct: false,
      why: 'Syncing clocks is worth doing on machines you manage. The staff clocks are already right, though, and the wrong one is on a shopper’s laptop that you cannot control.',
      flow: {
        label: 'Staff clocks are synced, the shopper clock stays slow and the answer still sorts first',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { at: 'staff', note: 'The staff computers sync their clocks. Nothing changes, because they were right.', tag: { staff: 'synced' } },
          { from: 'staff', to: 'api', label: '“Size?” 10:00', note: 'The question is stamped as before.' },
          { from: 'shop', to: 'api', label: '“Medium” 09:57', note: 'The shopper’s laptop is still slow.' },
          { from: 'api', to: 'staff', label: 'sorted by time', kind: 'response', note: 'The answer is still shown first.', set: { staff: 'hot' }, tag: { staff: 'answer first' } },
        ],
      },
    },
  ],
  explainSimply:
    'If everyone writes the time from their own watch on a note, one slow watch muddles the pile. A ticket machine at the counter hands out 1, 2, 3, and nobody’s watch matters.',
  costs:
    'Messages in one chat now take turns at the counter, and old messages need numbers filled in. The order is the order in which messages reached the server, which can differ from typing order if one was held up on the way.',
  lesson: { track: 'system-design', slug: 'design-chat' },
  bottleneck: 'staff',
};
