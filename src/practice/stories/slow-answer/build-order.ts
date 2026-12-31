import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const rules: FlowNode = { id: 'rules', label: 'packing rules', sub: '13 rules', x: 0.3, y: 3, w: 4.4, h: 2, kind: 'plain' };
const code: FlowNode = { id: 'code', label: 'order code', x: 9.5, y: 3, w: 4.2, h: 2, kind: 'server' };
const screen: FlowNode = { id: 'screen', label: 'packer screen', x: 19, y: 3, w: 4.4, h: 2, kind: 'client' };

export const buildOrder: Scenario = {
  id: 'build-order',
  title: 'The gift box that keeps packers waiting',
  situation:
    'A gift box has 12 packing steps and 13 rules such as “line the box before the mug goes in”, and the packer’s screen needs one order that obeys them all. The code builds all 479,001,600 possible orders, of which just 4 are valid, checks each and then shows one, which takes about 3 minutes. The rules have no loops, the steps are stored in no useful order, and new boxes get new rules.',
  question: 'How should the code produce a valid order?',
  problem: {
    label: 'The code builds and checks every possible order of 12 steps to find one that obeys the rules',
    w: 24,
    h: 10.5,
    nodes: [rules, code, screen],
    hops: [
      { from: 'rules', to: 'code', label: '12 steps', kind: 'data', note: 'The code loads the steps and the rules between them.' },
      { at: 'code', note: 'It builds order after order and tests each against the rules.', set: { code: 'hot' }, tag: { code: '479M orders' } },
      { at: 'code', note: 'Only 4 of them pass, and two more steps would mean 182 times as many orders.' },
      { from: 'code', to: 'screen', label: 'after 3 min', kind: 'error', note: 'The packer has been waiting all that time.' },
    ],
  },
  options: [
    {
      id: 'free-next',
      text: 'Place whatever waits for nothing, then repeat',
      correct: true,
      why: 'This is a topological sort. Count for each step how many steps must still come before it, place any with a count of zero, and lower the counts of those that followed it. Each step and rule is used about once, so 12 steps and 13 rules take next to no time.',
      flow: {
        label: 'Steps with nothing left before them are placed one by one, which frees the next ones',
        w: 24,
        h: 10.5,
        nodes: [rules, { ...code, tone: 'hot' }, screen, { id: 'ready', label: 'ready steps', sub: 'count is 0', x: 9.5, y: 8, w: 4.2, h: 2, kind: 'queue' }],
        hops: [
          { from: 'rules', to: 'code', label: 'count rules', kind: 'data', note: 'For each step the code counts the rules that hold it back.' },
          { from: 'code', to: 'ready', label: 'unfold box', note: 'Only unfolding the box has a count of zero, so it is ready.' },
          { from: 'ready', to: 'code', label: 'place it', note: 'It goes into the order, and the liner’s count drops to zero.', tag: { ready: 'liner next' } },
          { at: 'code', note: 'The same move repeats until all 12 steps are placed.', set: { code: 'good' }, tag: { code: '25 units' } },
          { from: 'code', to: 'screen', label: 'valid order', kind: 'response', note: 'The order appears at once.' },
        ],
      },
    },
    {
      id: 'random-tries',
      text: 'Try orders at random until one keeps the rules',
      correct: false,
      why: 'Random guessing works well when a good share of the guesses are right. Here only 4 in 479 million are, so it takes about 120 million tries on average. That is still the better part of a minute, and sometimes far more.',
      flow: {
        label: 'Random orders almost never obey the rules, so millions have to be tried',
        w: 24,
        h: 10.5,
        nodes: [rules, { ...code, tone: 'hot' }, screen],
        hops: [
          { at: 'code', note: 'It shuffles the 12 steps and tests the result.', tag: { code: 'shuffle' } },
          { at: 'code', note: 'Nearly every shuffle breaks some rule.', tag: { code: '120M tries' } },
          { from: 'code', to: 'screen', label: 'slow, unsure', kind: 'error', note: 'The wait is shorter on average, but still far too long and never the same twice.' },
        ],
      },
    },
    {
      id: 'sort-by-count',
      text: 'Sort steps by how many rules directly block them',
      correct: false,
      why: 'One sort is instant, and it puts the steps with no rules at the front. But the number of steps named directly before a step says nothing about how late those come. A step with one rule can sit at the end of a long chain. Counting every earlier step, near and far, would work, but then the code has to follow those chains first.',
      flow: {
        label: 'Sorting by the number of direct rules is instant but puts steps in an impossible order',
        w: 24,
        h: 10.5,
        nodes: [rules, { ...code, tone: 'hot' }, screen],
        hops: [
          { from: 'rules', to: 'code', label: 'count rules', kind: 'data', note: 'Weighing has one rule before it and adding filler has two.' },
          { at: 'code', note: 'So weighing is listed before filler, although it is meant to be last.', tag: { code: 'weigh early' } },
          { from: 'code', to: 'screen', label: 'broken order', kind: 'error', note: 'The packer is told to weigh a box that is not packed.', tag: { screen: 'wrong' } },
        ],
      },
    },
  ],
  explainSimply:
    'When you get dressed, you put on anything that needs nothing else first. Each item you put on frees others, like shoes after socks, until you are done.',
  costs:
    'It gives one of the valid orders, not the fastest to carry out. If someone adds rules that go in a circle, the list comes out short, so the code must check that all steps are in it and report the problem.',
  lesson: { track: 'generic-cs', slug: 'topological-sort' },
  bottleneck: 'code',
};
