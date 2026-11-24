import { compile } from '@mdx-js/mdx';
import { remarkSteps } from './remark-steps';
import { stepTitles } from '../content-index/parse';

const cases = [
  '## A\n\nSome text\n---\n',
  '## A\n\n<Callout kind="rule">\n## x\n</Callout>\n',
  '## A\n\n  ## B\n',
  '## A\n\n````md\n```\n## fake\n```\n````\n',
  '## The **fast** way\n\n## Big-O in C#\n',
  'intro\n\n## One\n\n> ## quoted\n\n- ## listed\n\n## Two\n',
];

test.each(cases)('index and renderer agree on steps for %j', async (src) => {
  const out = String(await compile(src, { remarkPlugins: [remarkSteps] }));
  const rendered = [...out.matchAll(/title: "((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
  expect(rendered).toEqual(stepTitles(src));
});
