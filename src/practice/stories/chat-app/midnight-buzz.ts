import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const group: FlowNode = { id: 'group', label: 'group chat', x: 0.3, y: 1, w: 3.8, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 6.8, y: 1, w: 4, h: 2, kind: 'server' };
const push: FlowNode = { id: 'push', label: 'push service', x: 13.5, y: 1, w: 4, h: 2, kind: 'external' };
const phone: FlowNode = { id: 'phone', label: 'phone', x: 20.2, y: 1, w: 3, h: 2, kind: 'client' };
const jobs: FlowNode = { id: 'jobs', label: 'delayed jobs', x: 6.8, y: 5.6, w: 4, h: 2, kind: 'queue' };

export const midnightBuzz: Scenario = {
  id: 'midnight-buzz',
  title: 'Sixty buzzes before bed',
  situation:
    'In a lively collectors’ group, 60 messages can arrive in one minute, and the API sends a separate push notification for each, so a member’s phone buzzes 60 times. Members want to hear soon that people are talking, and some have started to remove the app.',
  question: 'How do you keep members informed without all that buzzing?',
  problem: {
    label: 'Sixty messages in a minute become sixty notifications on one phone',
    w: 24,
    h: 8,
    nodes: [group, api, push, phone],
    hops: [
      { from: 'group', to: 'api', label: '60 messages', note: 'The group gets very talkative for a minute.' },
      { from: 'api', to: 'push', label: '60 pushes', note: 'Each message asks for its own notification.' },
      { from: 'push', to: 'phone', label: 'buzz × 60', kind: 'event', note: 'The phone buzzes about once a second.', set: { phone: 'hot' }, tag: { phone: '60 buzzes' } },
      { at: 'phone', note: 'The member cannot tell what matters, and starts to think about removing the app.', tag: { phone: 'fed up' } },
    ],
  },
  options: [
    {
      id: 'mute-busy',
      text: 'Turn notifications off for chats that get busy',
      correct: false,
      why: 'A mute switch that each person chooses is worth offering. Doing it for them means members hear nothing at the very moment the group is active, although they want to know.',
      flow: {
        label: 'The busy group is muted and the member hears nothing at all',
        w: 24,
        h: 8,
        nodes: [group, api, push, phone],
        hops: [
          { from: 'group', to: 'api', label: '60 messages', note: 'The same busy minute.' },
          { at: 'api', note: 'The server sees a busy chat and stops notifying for it.', tag: { api: 'muted' } },
          { at: 'phone', note: 'The phone stays silent, and the member misses the whole talk.', set: { phone: 'hot' }, tag: { phone: 'no news' } },
        ],
      },
    },
    {
      id: 'join-them',
      text: 'Join one chat’s messages into one notice a minute',
      correct: true,
      why: 'The first message is pushed at once. Later ones in that chat are only counted for a minute, and a delayed job then sends one notification such as “59 new messages”. A member gets 2 buzzes instead of 60, and the messages themselves still arrive in the chat.',
      flow: {
        label: 'The first message is pushed at once and the other fifty-nine become one summary',
        w: 24,
        h: 8,
        nodes: [group, api, push, phone, jobs],
        hops: [
          { from: 'group', to: 'api', label: '60 messages', note: 'The same busy minute.' },
          { from: 'api', to: 'push', label: 'first one', note: 'The news that people are talking goes out straight away.' },
          { from: 'api', to: 'jobs', label: 'run in 60 s', kind: 'event', note: 'One job per member and chat stands for all that follows.' },
          { from: 'jobs', to: 'push', label: '59 new', kind: 'event', note: 'After the minute it counts what came after the first and is still unread. It sends a single summary, or nothing if there is none.' },
          { from: 'push', to: 'phone', label: '2 buzzes', kind: 'event', note: 'The phone buzzes once at the start and once for the summary.', set: { phone: 'good' }, tag: { phone: 'calm' } },
        ],
      },
    },
    {
      id: 'slow-drip',
      text: 'Queue them and send one push every 10 seconds',
      correct: false,
      why: 'Pacing from a queue is right when a provider limits how fast you may send. Here every message still gets its own push: after one busy minute, 54 are still waiting, and the phone goes on buzzing for 9 more minutes.',
      flow: {
        label: 'Notifications are paced, so old ones keep buzzing long after the talk has ended',
        w: 24,
        h: 8,
        nodes: [group, api, push, phone, jobs],
        hops: [
          { from: 'group', to: 'api', label: '60 messages', note: 'The same busy minute.' },
          { from: 'api', to: 'jobs', label: '60 pushes', kind: 'event', note: 'All of them wait in line.' },
          { from: 'jobs', to: 'push', label: 'one per 10 s', kind: 'event', note: 'Only 6 leave each minute.', tag: { jobs: '54 waiting' } },
          { from: 'push', to: 'phone', label: 'buzz', kind: 'event', note: 'The phone is still buzzing 9 minutes later about messages that are old.', set: { phone: 'hot' }, tag: { phone: '10 minutes' } },
        ],
      },
    },
  ],
  explainSimply:
    'If sixty letters arrive at once, a good doorman does not ring your bell sixty times. He rings for the first, then once more to say there is a pile.',
  costs:
    'You have to track what each member has been told, and if the talk goes on there is still about one buzz a minute. A message that mentions someone by name may deserve its own push at once.',
  lesson: { track: 'devops', slug: 'ops-metrics-alerting' },
  bottleneck: 'phone',
};
