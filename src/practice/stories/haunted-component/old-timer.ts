import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const comp: FlowNode = { id: 'comp', label: 'component', sub: 'Countdown', x: 0.5, y: 1, w: 5, h: 2, kind: 'plain' };
const effect: FlowNode = { id: 'effect', label: 'effect', sub: 'starts the timer', x: 0.5, y: 7.5, w: 5, h: 2, kind: 'pattern' };
const state: FlowNode = { id: 'state', label: 'state', sub: 'left', x: 10, y: 4, kind: 'cache' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 19, y: 4, kind: 'client' };

export const oldTimer: Scenario = {
  id: 'old-timer',
  title: 'The countdown stops at 9',
  situation:
    'A flash deal banner should count down from 10 seconds. It shows 10, then 9, and stays on 9. An effect with an empty dependency list starts one timer, which runs `setLeft(left - 1)` every second, and a log shows that the timer keeps firing.',
  question: 'What do you change so the countdown keeps going?',
  problem: {
    label: 'A timer started by the first render asks for 9 on every tick, so the countdown never moves past 9',
    w: 24,
    h: 10.5,
    nodes: [comp, effect, state, screen],
    hops: [
      { from: 'comp', to: 'effect', label: 'first render', note: 'The first render has `left = 10`. Its effect starts the timer, and the empty list means it never starts again.' },
      { from: 'effect', to: 'state', label: 'setLeft(10 - 1)', note: 'One second later the timer asks for 9.', tag: { state: 'left = 9' } },
      { from: 'state', to: 'screen', label: 'shows 9', kind: 'data', note: 'The component renders again and the screen shows 9.' },
      { from: 'effect', to: 'state', label: 'setLeft(10 - 1)', note: 'The next tick asks for 9 again. This timer was made during the first render.' },
      { at: 'screen', note: '9 is already the value, so nothing changes. Every later tick does the same.', set: { screen: 'hot' }, tag: { screen: 'stuck at 9' } },
    ],
  },
  options: [
    {
      id: 'updater',
      text: 'Pass `setLeft` a function of the latest value',
      correct: true,
      why: 'With `setLeft((n) => n - 1)`, React hands the function the latest value on each tick, so the timer no longer depends on what the first render saw. The effect must also return a cleanup that calls `clearInterval`, or a second timer can run beside the first and count twice as fast. It still counts past 0, so write `Math.max(0, n - 1)`, or stop the timer at 0.',
      flow: {
        label: 'Each tick subtracts one from the value React holds now, so the screen counts down',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'effect', to: 'state', label: 'n => n - 1', note: 'The timer no longer sends a number. It sends the rule for making one.', tag: { state: 'left = 9' } },
          { from: 'effect', to: 'state', label: 'n => n - 1', note: 'React gives the function the value it holds now, which is 9.', tag: { state: 'left = 8' } },
          { from: 'state', to: 'screen', label: 'shows 8', kind: 'data', note: 'The value changed, so the screen follows.', set: { screen: 'good' }, tag: { screen: 'counting down' } },
          { from: 'effect', to: 'state', label: 'n => n - 1', note: 'The same single timer keeps working until the effect’s cleanup stops it.', tag: { state: 'left = 7' } },
        ],
      },
    },
    {
      id: 'faster',
      text: 'Make the timer tick every 100 ms instead',
      correct: false,
      why: 'A shorter interval makes a display smoother when each tick works out a fresh number, for example from the clock. Here every tick still computes 10 - 1. You get the same 9 ten times a second.',
      flow: {
        label: 'A faster timer asks for 9 ten times a second and the screen stays on 9',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'effect', to: 'state', label: '10 - 1', note: 'The timer now fires after a tenth of a second.', tag: { state: 'left = 9' } },
          { from: 'effect', to: 'state', label: '10 - 1', note: 'It was still made in the first render, so it computes the same sum.' },
          { from: 'state', to: 'screen', label: 'still 9', kind: 'error', note: 'Nothing new arrives, however often the timer fires.', tag: { screen: 'stuck at 9' } },
        ],
      },
    },
    {
      id: 'twice',
      text: 'Call `setLeft(left - 1)` twice on each tick',
      correct: false,
      why: 'Two setter calls in a row are queued and applied in order, so two calls can add up when each builds on the one before. These two both send the finished number 9. The second call replaces 9 with 9.',
      flow: {
        label: 'Two calls on each tick both ask for 9, so the countdown stays on 9',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, state, { ...screen, tone: 'hot' }],
        hops: [
          { from: 'effect', to: 'state', label: 'setLeft(9)', note: 'The first call works out 10 - 1.', tag: { state: 'left = 9' } },
          { from: 'effect', to: 'state', label: 'setLeft(9)', note: 'The second call reads the same `left`, which is still 10 for this timer.' },
          { from: 'state', to: 'screen', label: 'still 9', kind: 'error', note: 'The next ticks repeat this, so the screen never reaches 8.', tag: { screen: 'stuck at 9' } },
        ],
      },
    },
  ],
  explainSimply:
    'You ask a friend to cross one day off your holiday count every morning, but you gave them a photo of the calendar from day one. Each morning they read 10 in the photo and write 9. Tell them “take one off whatever the calendar says now”.',
  costs:
    'The function can only use the value it is given, so anything else the timer reads is still from the first render. Counting ticks also drifts, for example when a browser slows timers in a hidden tab. For a real deadline, work out the time left from the end time.',
  lesson: { track: 'frameworks', slug: 'state-props' },
  bottleneck: 'screen',
};
