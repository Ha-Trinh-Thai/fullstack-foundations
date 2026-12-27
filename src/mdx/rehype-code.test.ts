import { compile } from '@mdx-js/mdx';
import { rehypeCode } from './rehype-code';

const compiled = async (mdx: string) => String(await compile(mdx, { rehypePlugins: [rehypeCode] }));

test('a highlighted block compiles to one HTML string, not one JSX call per token', async () => {
  const js = await compiled('```ts\nconst total: number = items.length * 2;\n```\n');
  expect(js).toContain('dangerouslySetInnerHTML');
  expect(js).not.toMatch(/_jsxs?\((_components\.span|"span")/);
});

test('code that looks like markup is escaped', async () => {
  const js = await compiled('```html\n<img src=x onerror="alert(1)">\n```\n');
  expect(js).not.toContain('<img');
  expect(js).toMatch(/&#x3C;|&lt;/);
});
