import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'voucher test', x: 0.5, y: 1, w: 5, kind: 'worker' };
const code: FlowNode = { id: 'code', label: 'voucher rule', sub: 'ends 31 December', x: 9.5, y: 1, w: 5, kind: 'server' };
const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 7.5, w: 5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 4.5, kind: 'server' };

export const newYearTest: Scenario = {
  id: 'new-year-test',
  title: 'Red on New Year’s Day',
  situation:
    'A test expects the code `WELCOME` to take €5 off, and it passed all year. On 1 January it fails on every run, although nobody changed anything: the voucher really did end on 31 December, as the rule in the code intends.',
  question: 'An urgent fix is waiting behind this red build. How do you repair the test for good?',
  problem: {
    label: 'The voucher test reads the real calendar and fails once the voucher has ended, blocking the build',
    w: 24,
    h: 10.5,
    nodes: [tests, code, build, shop],
    hops: [
      { from: 'tests', to: 'code', label: 'use WELCOME', note: 'The rule asks the computer what day it is.' },
      { at: 'code', note: 'It is 1 January, so the voucher has ended.', tag: { code: '1 January' } },
      { from: 'code', to: 'tests', label: 'no discount', kind: 'error', note: 'The code is right and the test is out of date.', set: { tests: 'hot' } },
      { from: 'tests', to: 'build', label: 'red', kind: 'error', note: 'The result depends on when you run it.', set: { build: 'down' } },
      { at: 'shop', note: 'An urgent fix for the shop cannot go out.', tag: { shop: 'fix waiting' } },
    ],
  },
  options: [
    {
      id: 'run-again',
      text: 'Run the test again each time it fails',
      correct: false,
      why: 'A retry can get past a rare hiccup, such as a slow network. This failure is not random: from 1 January the answer is the same on every run.',
      flow: {
        label: 'Running the test again fails in the same way every time',
        w: 24,
        h: 10.5,
        nodes: [tests, code, { ...build, tone: 'hot' }, shop],
        hops: [
          { from: 'tests', to: 'code', label: 'try again', note: 'Nothing about the day has changed.' },
          { from: 'code', to: 'tests', label: 'no discount', kind: 'error', note: 'The voucher is still over.' },
          { from: 'tests', to: 'code', label: 'and again', note: 'Each try costs more waiting.' },
          { from: 'tests', to: 'build', label: 'still red', kind: 'error', note: 'No number of tries turns back the calendar.', set: { build: 'down' } },
        ],
      },
    },
    {
      id: 'fixed-date',
      text: 'Fix the date that the test treats as today',
      correct: true,
      why: 'With Vitest, `vi.useFakeTimers()` and `vi.setSystemTime` let the test choose what the code sees as now. Set a day in December to check the discount, add a second case in January to check the refusal, and restore the real timers afterwards. The answer is then the same whenever you run it.',
      flow: {
        label: 'The test chooses the day, checks both sides of the end and passes whenever it runs',
        w: 24,
        h: 10.5,
        nodes: [tests, code, { ...build, tone: 'hot' }, shop],
        hops: [
          { from: 'tests', to: 'code', label: 'on 31 December', note: 'The test sets this day before it calls.' },
          { from: 'code', to: 'tests', label: '€5 off', kind: 'response', note: 'The voucher still applies on its last day.' },
          { from: 'tests', to: 'code', label: 'on 1 January', note: 'A second case covers the other side.' },
          { from: 'code', to: 'tests', label: 'refused', kind: 'response', note: 'The end of the voucher is now tested too.', set: { tests: 'good' } },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'It will be green next year as well.', set: { build: 'good' } },
          { from: 'build', to: 'shop', label: 'urgent fix', kind: 'event', note: 'The waiting release goes out.', set: { shop: 'good' } },
        ],
      },
    },
    {
      id: 'later-end',
      text: 'Move the voucher’s end date ten years on',
      correct: false,
      why: 'Changing the end date is right when the business extends an offer. Here the offer is over: this would turn the build green and hand out €5 for ten more years. The test would still break one day.',
      flow: {
        label: 'Moving the end date turns the build green and keeps the discount running in the live shop',
        w: 24,
        h: 10.5,
        nodes: [tests, code, { ...build, tone: 'hot' }, shop],
        hops: [
          { at: 'code', note: 'The end moves to 31 December 2036.', tag: { code: 'ends 2036' } },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'The test is happy for now.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The rule ships along with the urgent fix.' },
          { at: 'shop', note: 'Shoppers keep taking €5 off an offer that ended.', set: { shop: 'down' }, tag: { shop: 'losing €5' } },
        ],
      },
    },
  ],
  explainSimply:
    'You check that a shop’s alarm rings after closing time. You do not wait for night, and you do not change the opening hours. You set the alarm’s clock to the hour you want to try.',
  costs:
    'The rule must read the time in a way the test can control, and each such test must put the real clock back. It says nothing about the time zone or clock of the live server, which decide when midnight arrives there.',
  lesson: { track: 'testing', slug: 'unit-tests' },
  bottleneck: 'build',
};
