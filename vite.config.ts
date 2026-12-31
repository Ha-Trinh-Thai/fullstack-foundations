import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { remarkSteps } from './src/lesson/remark-steps';
import { rehypeCode } from './src/mdx/rehype-code';
import { contentPlugin } from './src/content-index/vite-plugin';
import { practicePlugin } from './src/practice/vite-plugin';

export default defineConfig({
  base: './',
  plugins: [
    contentPlugin(),
    practicePlugin(),
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, [remarkGfm, { singleTilde: false }], remarkSteps],
        rehypePlugins: [rehypeCode],
      }),
    },
    react({ include: /\.(mdx|tsx?|jsx?)$/ }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
