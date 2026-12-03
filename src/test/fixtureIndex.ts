import type { ContentIndex, LessonMeta, Status } from '../content-index/types';

export const L = (
  track: string,
  module: string,
  slug: string,
  order: number,
  status: Status = 'ready',
  steps: string[] = ['One', 'Two', 'Three'],
): LessonMeta => ({
  track,
  module,
  slug,
  title: slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  order,
  summary: `Summary of ${slug}`,
  status,
  path: `/content/${track}/${module}/${slug}.mdx`,
  steps,
  stepInfo: steps.map((title) => ({ title, short: title })),
  learn: [],
});

export const fixtureIndex: ContentIndex = {
  tracks: [
    {
      id: 'generic-cs', title: 'Generic CS', description: 'Algorithms', color: 'generic-cs', order: 1,
      modules: [
        { id: 'foundations', title: 'Foundations', lessons: [L('generic-cs', 'foundations', 'big-o', 1), L('generic-cs', 'foundations', 'recursion', 2, 'stub')] },
        { id: 'trees', title: 'Trees', lessons: [] },
      ],
    },
    {
      id: 'frontend', title: 'Frontend', description: 'Browsers', color: 'frontend', order: 2,
      modules: [{ id: 'css', title: 'CSS', groups: ['Layout'], lessons: [{ ...L('frontend', 'css', 'box-model', 1, 'draft'), group: 'Layout' }] }],
    },
    {
      id: 'backend', title: 'Backend', description: 'One service', color: 'backend', order: 3,
      modules: [{ id: 'http', title: 'HTTP', lessons: [L('backend', 'http', 'requests', 1, 'stub')] }],
    },
    {
      id: 'system-design', title: 'System Design', description: 'Many machines', color: 'system-design', order: 4,
      modules: [
        { id: 'foundations', title: 'Foundations', lessons: [L('system-design', 'foundations', 'napkin-math', 1), L('system-design', 'foundations', 'latency', 2, 'stub'), L('system-design', 'foundations', 'next-one', 3)] },
      ],
    },
  ],
};
