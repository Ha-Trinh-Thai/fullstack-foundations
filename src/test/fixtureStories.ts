import type { FlowSpec, Story } from '../practice/types';

/** A small valid flow: two boxes well apart and three hops. `name` makes every text unique. */
const flow = (name: string): FlowSpec => ({
  label: `Flow ${name}`,
  nodes: [
    { id: 'client', label: 'Client', x: 2, y: 4, kind: 'client' },
    { id: 'server', label: 'Server', x: 16, y: 4, kind: 'server' },
  ],
  hops: [
    { from: 'client', to: 'server', note: `${name}: request sent` },
    { at: 'server', note: `${name}: server works` },
    { from: 'server', to: 'client', note: `${name}: reply sent`, kind: 'response' },
  ],
});

const scenario = (id: string, title: string): Story['scenarios'][number] => ({
  id,
  title,
  situation: `Situation of ${id}`,
  question: `Question of ${id}?`,
  problem: flow(`${id} problem`),
  options: ['wrong-a', 'right', 'wrong-b'].map((option) => ({
    id: option,
    text: `Choice ${option} of ${id}`,
    correct: option === 'right',
    why: `Because ${option} in ${id}`,
    flow: flow(`${id} ${option}`),
  })),
  explainSimply: `Simple explanation of ${id}`,
  costs: `Costs of ${id}`,
  lesson: { track: 'system-design', slug: 'napkin-math' },
  bottleneck: 'server',
});

export const fixtureStories: Story[] = [
  {
    id: 'demo',
    title: 'Demo story',
    topic: 'Demo topic',
    summary: 'Summary of the demo story',
    intro: 'Intro of the demo story',
    color: 'system-design',
    scenarios: [scenario('one', 'First outage'), scenario('two', 'Second outage')],
  },
];
